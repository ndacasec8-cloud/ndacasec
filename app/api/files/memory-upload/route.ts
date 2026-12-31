import { NextResponse } from "next/server"
import { getObjectStoreMode } from "@/server/config/env"
import { getObjectStore } from "@/server/files"
import { verifyMemoryToken } from "@/server/files/memory-store"

export const PUT = async (request: Request) => {
  if (getObjectStoreMode() !== "memory") {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const url = new URL(request.url)
  const key = url.searchParams.get("key") ?? ""
  const contentType = url.searchParams.get("contentType") ?? ""
  const expires = url.searchParams.get("expires") ?? ""
  const token = url.searchParams.get("token") ?? ""
  const payload = `upload:${key}:${contentType}:${expires}`
  if (!key || !verifyMemoryToken(payload, token) || Date.parse(expires) < Date.now()) {
    return NextResponse.json({ error: "Upload grant is invalid or expired" }, { status: 403 })
  }
  const body = new Uint8Array(await request.arrayBuffer())
  await getObjectStore().put(key, body, contentType)
  return NextResponse.json({ ok: true })
}
