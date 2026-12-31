import { NextResponse } from "next/server"
import { getSql } from "@/server/db/client"
import { log } from "@/server/log"

export const dynamic = "force-dynamic"

export const GET = async () => {
  try {
    const sql = getSql()
    await sql`select 1 as ok`
    return NextResponse.json({
      ok: true,
      database: "up",
      time: new Date().toISOString(),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "unavailable"
    log.error("health.failed", { error: message })
    return NextResponse.json({ ok: false, database: "down" }, { status: 503 })
  }
}
