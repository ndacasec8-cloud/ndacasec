import type { SchoolConfig } from "@/school/school.config"
import { isRole } from "@/server/auth/roles"
import { formatDateTime } from "@/ui/format"
import { roleLabel, sentenceCase, statusLabel } from "@/ui/labels"

export type AuditChange = { label: string; before: string | null; after: string | null }

export type AuditDetails = { changes: AuditChange[]; note: string | null }

type AuditValues = { action: string; previousValue: unknown; newValue: unknown }

const HIDDEN = "Hidden"
const MAX_CHANGES = 40
const MAX_TEXT = 200

const SECRET_WORDS = new Set([
  "password",
  "passcode",
  "token",
  "secret",
  "otp",
  "code",
  "hash",
  "checksum",
  "cookie",
  "credential",
  "credentials",
])
const PRIVATE_WORDS = new Set(["note", "notes"])
const PRIVATE_ACTIONS = /^(case_note|at_risk|follow_up)\./
const SECRET_TEXT = /token=|\b(password|passcode|otp)\b\s*(is|:|=)|\bcode\b\s*(is|:|=)?\s*\d{4,}|[A-Za-z0-9_+/=-]{40,}/i

const wordsOf = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const flatten = (value: unknown, path: string[] = [], leaves = new Map<string, { path: string[]; value: unknown }>()) => {
  if (isRecord(value)) {
    for (const [key, entry] of Object.entries(value)) flatten(entry, [...path, key], leaves)
  } else if (Array.isArray(value) && value.some(isRecord)) {
    value.forEach((entry, index) => flatten(entry, [...path, String(index + 1)], leaves))
  } else if (value !== null && value !== undefined) {
    leaves.set(path.join("."), { path, value })
  }
  return leaves
}

const labelOf = (path: string[]) => {
  if (path.length === 0) return "Value"
  return path.map((part, index) => (index === 0 ? sentenceCase(wordsOf(part).join(" ")) : wordsOf(part).join(" "))).join(", ")
}

const describe = (value: unknown, key: string, labels: SchoolConfig["roleLabels"]): string => {
  if (typeof value === "boolean") return value ? "On" : "Off"
  if (Array.isArray(value)) {
    return value.length === 0 ? "None" : value.map((entry) => describe(entry, key, labels)).join(", ")
  }
  const text = String(value)
  if (text.trim() === "") return "Empty"
  if (/^\/api\/brand\//.test(text)) return "Uploaded image"
  if (key === "status" || key === "decision") return statusLabel(text)
  if (key === "role" && isRole(text)) return roleLabel(text, labels)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text) && !Number.isNaN(Date.parse(text))) {
    return formatDateTime(new Date(text))
  }
  if (SECRET_TEXT.test(text)) return HIDDEN
  if (/^[a-z]+([_.][a-z]+)+$/.test(text)) return sentenceCase(text)
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text
}

const permissionChanges = (before: unknown, after: unknown): AuditChange[] => {
  const previous = Array.isArray(before) ? before.map(String) : []
  const next = Array.isArray(after) ? after.map(String) : []
  const list = (items: string[]) => items.map(sentenceCase).join(", ")
  const added = next.filter((item) => !previous.includes(item))
  const removed = previous.filter((item) => !next.includes(item))
  return [
    ...(added.length > 0 ? [{ label: "Permissions added", before: null, after: list(added) }] : []),
    ...(removed.length > 0 ? [{ label: "Permissions removed", before: list(removed), after: null }] : []),
  ]
}

export const describeChanges = (row: AuditValues, labels: SchoolConfig["roleLabels"]): AuditDetails => {
  if (PRIVATE_ACTIONS.test(row.action)) {
    return { changes: [], note: "The details are private, so they are not shown here." }
  }
  if (row.action === "overlay.draft_saved") {
    return { changes: [], note: "A draft was saved. Drafts do not change the live site." }
  }
  if (row.action === "roles.permissions_update") {
    return { changes: permissionChanges(row.previousValue, row.newValue), note: null }
  }
  const isOverlay = row.action.startsWith("overlay.")
  const next = isOverlay && isRecord(row.newValue) ? row.newValue.document : row.newValue
  const before = flatten(row.previousValue)
  const after = flatten(next)
  const changes: AuditChange[] = []
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const previous = before.get(id)
    const current = after.get(id)
    const path = (current ?? previous)!.path
    const key = path.at(-1) ?? ""
    const words = path.flatMap(wordsOf)
    if (/^ids?$/.test(wordsOf(key).at(-1) ?? "")) continue
    if (JSON.stringify(previous?.value) === JSON.stringify(current?.value)) continue
    const hidden = words.some((word) => SECRET_WORDS.has(word) || PRIVATE_WORDS.has(word))
    const show = (leaf: { value: unknown } | undefined) =>
      leaf === undefined ? null : hidden ? HIDDEN : describe(leaf.value, key, labels)
    changes.push({ label: labelOf(path), before: show(previous), after: show(current) })
  }
  const extra = changes.length - MAX_CHANGES
  return {
    changes: changes.slice(0, MAX_CHANGES),
    note: extra > 0 ? `${extra} more changes are not listed.` : null,
  }
}
