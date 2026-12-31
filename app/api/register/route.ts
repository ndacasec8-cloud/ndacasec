import { NextResponse } from "next/server"
import { assertSameOrigin, handleRouteError } from "@/server/http"
import {
  assertPublicRole,
  registerAlumni,
  registerEmployer,
  registerStudent,
} from "@/server/services/registration"

export const POST = async (request: Request) => {
  try {
    assertSameOrigin(request)
    const body = (await request.json()) as Record<string, unknown>
    const role = assertPublicRole(String(body.role ?? ""))
    if (role === "student") {
      const result = await registerStudent({
        fullName: String(body.fullName ?? ""),
        matricNumber: String(body.matricNumber ?? ""),
        department: String(body.department ?? ""),
        level: String(body.level ?? ""),
        email: String(body.email ?? ""),
        password: String(body.password ?? ""),
        privacyAccepted: Boolean(body.privacyAccepted),
      })
      return NextResponse.json(result, { status: 201 })
    }
    if (role === "alumni") {
      const result = await registerAlumni({
        fullName: String(body.fullName ?? ""),
        matricNumber: String(body.matricNumber ?? ""),
        graduationYear: Number(body.graduationYear),
        email: String(body.email ?? ""),
        password: String(body.password ?? ""),
        privacyAccepted: Boolean(body.privacyAccepted),
      })
      return NextResponse.json(result, { status: 201 })
    }
    const result = await registerEmployer({
      organisationName: String(body.organisationName ?? ""),
      cacNumber: String(body.cacNumber ?? ""),
      officialEmail: String(body.officialEmail ?? ""),
      contactPerson: String(body.contactPerson ?? ""),
      phone: body.phone ? String(body.phone) : undefined,
      industry: body.industry ? String(body.industry) : undefined,
      address: body.address ? String(body.address) : undefined,
      password: String(body.password ?? ""),
      privacyAccepted: Boolean(body.privacyAccepted),
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
