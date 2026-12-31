import { NextResponse } from "next/server"
import { getSchoolConfig } from "@/server/config/school"

export const GET = () => {
  const school = getSchoolConfig()
  return NextResponse.json({
    ok: true,
    centre: school.shortName,
  })
}
