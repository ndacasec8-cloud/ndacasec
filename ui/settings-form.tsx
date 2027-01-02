"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { Briefcase, Clock, Layers, ShieldCheck, Users } from "lucide-react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { applyOptimisticSetting } from "@/ui/settings-toggle"

type SettingsFormProps = {
  settings: Record<string, unknown>
}

type SettingItem = {
  key: string
  label: string
  description: string
}

const SETTING_GROUPS: {
  title: string
  icon: ReactNode
  note?: ReactNode
  items: SettingItem[]
}[] = [
  {
    title: "Verification & Onboarding",
    icon: <ShieldCheck size={18} className="text-[var(--color-primary)]" aria-hidden="true" />,
    items: [
      {
        key: "studentVerificationRequired",
        label: "Student verification required",
        description: "Match registering students against the imported matric list; unmatched accounts wait for staff review.",
      },
      {
        key: "publicEmployerSelfRegistration",
        label: "Public employer self-registration",
        description: "Allow employers to start registration from the public site before submitting CAC documents.",
      },
      {
        key: "profileRequiredBeforeApply",
        label: "Profile required before applying",
        description: "Block job applications until required student or alumni profile fields are complete.",
      },
    ],
  },
  {
    title: "Opportunities & Applications",
    icon: <Briefcase size={18} className="text-[var(--color-primary)]" aria-hidden="true" />,
    items: [
      {
        key: "applicationWithdrawalAllowed",
        label: "Allow application withdrawal",
        description: "Let applicants withdraw active applications before final selection.",
      },
      {
        key: "deadlineExceptionEnabled",
        label: "Allow deadline exceptions",
        description: "Permit centre administrators to grant named deadline extensions on closed listings.",
      },
      {
        key: "applicationDraftsEnabled",
        label: "Save application drafts",
        description: "Allow applicants to save incomplete applications before submitting.",
      },
    ],
  },
  {
    title: "Counselling, Alumni & Teams",
    icon: <Users size={18} className="text-[var(--color-primary)]" aria-hidden="true" />,
    items: [
      {
        key: "bookingAutoConfirm",
        label: "Auto-confirm counselling bookings",
        description: "Automatically confirm open slot bookings without waiting for counsellor approval.",
      },
      {
        key: "alumniCounsellingEnabled",
        label: "Alumni counselling",
        description: "Allow alumni accounts to book career counselling appointments.",
      },
      {
        key: "guestCounsellingEnabled",
        label: "Guest counselling booking",
        description: "Allow unauthenticated visitors to request an initial counselling slot.",
      },
      {
        key: "alumniDirectoryOptIn",
        label: "Alumni directory opt-in",
        description: "Let graduates choose whether their profile appears in Alumni Connect.",
      },
      {
        key: "mentoringEnabled",
        label: "Alumni mentoring",
        description: "Allow approved alumni to offer mentoring slots to current students.",
      },
      {
        key: "employerTeamsEnabled",
        label: "Employer organisation teams",
        description: "Allow approved employers to add extra recruiter accounts under their organisation.",
      },
    ],
  },
  {
    title: "Active Modules",
    icon: <Layers size={18} className="text-[var(--color-primary)]" aria-hidden="true" />,
    note: (
      <p className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
        Both these switches and{" "}
        <Link href="/system/customiser" className="font-semibold underline">
          School Customiser → Campus
        </Link>{" "}
        must be enabled for a module to appear in navigation and dashboards.
      </p>
    ),
    items: [
      { key: "eventsModule", label: "Events", description: "Publish career fairs, workshops, and seminars." },
      { key: "resourcesModule", label: "Career resources", description: "Share guides, handouts, and career videos." },
      { key: "counsellingModule", label: "Counselling", description: "Appointments, case notes, and at-risk tracking." },
      { key: "alumniModule", label: "Alumni network", description: "Alumni directory, mentoring, and graduate outcomes." },
      { key: "siwesModule", label: "Industrial training (SIWES)", description: "Placement requests, logbooks, mid-point checks, and evaluations." },
      { key: "traineeSeasonsModule", label: "Graduate-trainee seasons", description: "Time-bounded seasonal recruitment windows." },
      { key: "cvClinicModule", label: "CV clinic", description: "Staff CV review and revision workflow." },
      { key: "outcomesModule", label: "Graduate outcomes", description: "6-month and 12-month graduate destination surveys." },
      { key: "readinessScores", label: "Readiness scores", description: "Department and student employability readiness indicators." },
    ],
  },
  {
    title: "Review rules",
    icon: <ShieldCheck size={18} className="text-[var(--color-primary)]" aria-hidden="true" />,
    items: [
      {
        key: "materialIdentityReview",
        label: "Material identity review",
        description: "Ask staff to review a material identity change before the new details are used.",
      },
    ],
  },
]

const LABEL_MAP: Record<string, string> = {
  opportunityApprovalMode: "Opportunity approval mode",
  sessionIdleMinutes: "Session idle timeout (minutes)",
  sessionAbsoluteHours: "Session maximum lifetime (hours)",
  retentionDays: "Data retention period (days)",
  ...Object.fromEntries(SETTING_GROUPS.flatMap((g) => g.items.map((i) => [i.key, i.label]))),
}

export const SettingsForm = ({ settings }: SettingsFormProps) => {
  const [values, setValues] = useState(settings)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const save = async (key: string, value: unknown) => {
    setMessage("")
    setError("")
    const previous = values[key]
    setValues((current) => applyOptimisticSetting(current, key, value))
    const response = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, value }),
    })
    const body = (await response.json()) as { error?: string; value?: unknown }
    if (!response.ok) {
      setValues((current) => applyOptimisticSetting(current, key, previous))
      setError(body.error ?? "Setting could not be saved.")
      return
    }
    setValues((current) => ({ ...current, [key]: body.value }))
    const friendly = LABEL_MAP[key] ?? key
    const displayValue =
      typeof body.value === "boolean" ? (body.value ? "turned on" : "turned off") : String(body.value)
    setMessage(`Saved "${friendly}" (${displayValue}).`)
  }

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Briefcase size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[var(--color-heading)]">Listing Approval Workflow</h2>
        </div>
        <Field
          id="opportunityApprovalMode"
          label="Opportunity approval mode"
          hint="Choose whether verified employers publish immediately or wait for centre review."
        >
          <Select
            id="opportunityApprovalMode"
            value={String(values.opportunityApprovalMode ?? "school_review")}
            onChange={(event) => void save("opportunityApprovalMode", event.target.value)}
          >
            <option value="school_review">School review (Centre approves before publishing)</option>
            <option value="auto_approve">Auto approve (verified employers publish immediately)</option>
          </Select>
        </Field>
      </section>

      {SETTING_GROUPS.map((group) => (
        <section key={group.title} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
          <div className="mb-3 flex items-center gap-2">
            {group.icon}
            <h2 className="text-base font-semibold text-[var(--color-heading)]">{group.title}</h2>
          </div>
          {group.note}
          <div className="divide-y divide-[var(--color-border)]">
            {group.items.map((item) => (
              <label key={item.key} className="flex cursor-pointer items-start gap-3 py-3">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4"
                  checked={Boolean(values[item.key])}
                  onChange={(event) => void save(item.key, event.target.checked)}
                />
                <span>
                  <span className="block text-sm font-medium text-[var(--color-heading)]">{item.label}</span>
                  <span className="block type-help">{item.description}</span>
                </span>
              </label>
            ))}
          </div>
        </section>
      ))}

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Layers size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[var(--color-heading)]">Document packs</h2>
        </div>
        <p className="mb-4 type-help">List the document kinds a student or graduate must upload, separated by commas.</p>
        <div className="grid gap-4 md:grid-cols-2">
          {(["studentDocumentPack", "graduateDocumentPack"] as const).map((key) => (
            <Field key={key} id={key} label={key === "studentDocumentPack" ? "Student documents" : "Graduate documents"}>
              <Input
                id={key}
                defaultValue={Array.isArray(values[key]) ? (values[key] as string[]).join(", ") : ""}
                onBlur={(event) =>
                  void save(
                    key,
                    event.target.value.split(",").map((item) => item.trim()).filter(Boolean),
                  )
                }
              />
            </Field>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Clock size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[var(--color-heading)]">Sessions &amp; Data Retention</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field id="sessionIdleMinutes" label="Session idle timeout (minutes)">
            <Input
              id="sessionIdleMinutes"
              type="number"
              defaultValue={Number(values.sessionIdleMinutes ?? 30)}
              onBlur={(event) => void save("sessionIdleMinutes", Number(event.target.value))}
            />
          </Field>
          <Field id="sessionAbsoluteHours" label="Session maximum lifetime (hours)">
            <Input
              id="sessionAbsoluteHours"
              type="number"
              defaultValue={Number(values.sessionAbsoluteHours ?? 12)}
              onBlur={(event) => void save("sessionAbsoluteHours", Number(event.target.value))}
            />
          </Field>
          <Field id="retentionDays" label="Data retention period (days)" hint="After this many days, a deactivated account is retired. The audit trail is kept.">
            <Input
              id="retentionDays"
              type="number"
              defaultValue={Number(values.retentionDays ?? 1825)}
              onBlur={(event) => void save("retentionDays", Number(event.target.value))}
            />
          </Field>
          <Field id="counsellingNoticeHours" label="Counselling notice period (hours)">
            <Input
              id="counsellingNoticeHours"
              type="number"
              defaultValue={Number(values.counsellingNoticeHours ?? 24)}
              onBlur={(event) => void save("counsellingNoticeHours", Number(event.target.value))}
            />
          </Field>
          <Field id="outcomeSurveyWindowDays" label="Outcome survey window (days)">
            <Input
              id="outcomeSurveyWindowDays"
              type="number"
              defaultValue={Number(values.outcomeSurveyWindowDays ?? 60)}
              onBlur={(event) => void save("outcomeSurveyWindowDays", Number(event.target.value))}
            />
          </Field>
          <Field id="documentMaxMb" label="Document size limit (MB)">
            <Input
              id="documentMaxMb"
              type="number"
              defaultValue={Math.round(Number(values.documentMaxBytes ?? 10485760) / (1024 * 1024))}
              onBlur={(event) => void save("documentMaxBytes", Number(event.target.value) * 1024 * 1024)}
            />
          </Field>
          <Field id="imageMaxMb" label="Image size limit (MB)">
            <Input
              id="imageMaxMb"
              type="number"
              defaultValue={Math.round(Number(values.imageMaxBytes ?? 2097152) / (1024 * 1024))}
              onBlur={(event) => void save("imageMaxBytes", Number(event.target.value) * 1024 * 1024)}
            />
          </Field>
          <Field id="deadlineAlertWindows" label="Deadline alerts" hint="Separate the windows with commas, for example 7d, 48h.">
            <Input
              id="deadlineAlertWindows"
              defaultValue={Array.isArray(values.deadlineAlertWindows) ? (values.deadlineAlertWindows as string[]).join(", ") : ""}
              onBlur={(event) =>
                void save(
                  "deadlineAlertWindows",
                  event.target.value.split(",").map((item) => item.trim()).filter(Boolean),
                )
              }
            />
          </Field>
        </div>
      </section>

      <Button type="button" variant="secondary" onClick={() => window.location.reload()}>
        Reload settings
      </Button>
    </div>
  )
}
