import { createHmac, timingSafeEqual } from "node:crypto"
import { getAppUrl, getAuthSecret } from "@/server/config/env"
import type { ObjectStore, SignedDownload, SignedUpload } from "@/server/files/object-store"

type StoredObject = { body: Uint8Array; contentType: string }

const globalStore = globalThis as typeof globalThis & {
  casecMemoryObjects?: Map<string, StoredObject>
}

const objects = (): Map<string, StoredObject> => {
  if (!globalStore.casecMemoryObjects) {
    globalStore.casecMemoryObjects = new Map()
  }
  return globalStore.casecMemoryObjects
}

const sign = (payload: string): string =>
  createHmac("sha256", getAuthSecret()).update(payload).digest("hex")

export const verifyMemoryToken = (payload: string, token: string): boolean => {
  const expected = Buffer.from(sign(payload), "hex")
  const actual = Buffer.from(token, "hex")
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

export const createMemoryStore = (): ObjectStore => ({
  put: async (key, body, contentType) => {
    objects().set(key, { body, contentType })
  },
  delete: async (key) => {
    objects().delete(key)
  },
  get: async (key) => objects().get(key)?.body ?? null,
  head: async (key) => {
    const stored = objects().get(key)
    if (!stored) return null
    return { size: stored.body.byteLength, contentType: stored.contentType }
  },
  signUpload: async (key, contentType, expiresSeconds): Promise<SignedUpload> => {
    const expiresAt = new Date(Date.now() + expiresSeconds * 1000)
    const payload = `upload:${key}:${contentType}:${expiresAt.toISOString()}`
    const url = new URL("/api/files/memory-upload", getAppUrl())
    url.searchParams.set("key", key)
    url.searchParams.set("contentType", contentType)
    url.searchParams.set("expires", expiresAt.toISOString())
    url.searchParams.set("token", sign(payload))
    return {
      url: url.toString(),
      method: "PUT",
      headers: { "content-type": contentType },
      expiresAt,
    }
  },
  signDownload: async (key, expiresSeconds): Promise<SignedDownload> => {
    const expiresAt = new Date(Date.now() + expiresSeconds * 1000)
    const payload = `download:${key}:${expiresAt.toISOString()}`
    const url = new URL("/api/files/memory-download", getAppUrl())
    url.searchParams.set("key", key)
    url.searchParams.set("expires", expiresAt.toISOString())
    url.searchParams.set("token", sign(payload))
    return { url: url.toString(), expiresAt }
  },
})
