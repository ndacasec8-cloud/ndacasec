import { NextResponse } from "next/server"
import { getObjectStoreMode } from "@/server/config/env"
import { getObjectStore } from "@/server/files"
import { verifyMemoryToken } from "@/server/files/memory-store"

export const GET = async (request: Request) => {
  if (getObjectStoreMode() !== "memory") {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const url = new URL(request.url)
  const key = url.searchParams.get("key") ?? ""
  const expires = url.searchParams.get("expires") ?? ""
  const token = url.searchParams.get("token") ?? ""
  const payload = `download:${key}:${expires}`
  if (!key || !verifyMemoryToken(payload, token) || Date.parse(expires) < Date.now()) {
    return NextResponse.json({ error: "Download grant is invalid or expired" }, { status: 403 })
  }
  const bytes = await getObjectStore().get(key)
  if (!bytes) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return new NextResponse(Buffer.from(bytes), {
    headers: { "content-type": "application/octet-stream" },
  })
}
