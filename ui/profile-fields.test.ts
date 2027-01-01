import { describe, expect, it } from "vitest"
import { defaultOverlayDocument } from "@/server/customiser/document"
import { checklistLabel, studentFieldVisibility } from "@/ui/profile-fields"

describe("profile completion labels and conditional fields", () => {
  it("maps checklist keys to overlay labels", () => {
    const labels = defaultOverlayDocument().profile.labels
    expect(checklistLabel("academicStatus", labels)).toBe("Academic status")
    expect(checklistLabel("passport_photo", labels)).toBe("Passport photograph")
    expect(checklistLabel("careerObjectives", labels)).toBe("Career objectives")
    expect(checklistLabel("cac_certificate", labels)).toBe("CAC certificate")
    expect(checklistLabel("contact_identification", labels)).toBe("Contact identification")
  })

  it("shows level for current students and graduate fields only when graduated", () => {
    expect(studentFieldVisibility("current_student")).toEqual({
      level: true,
      graduationYear: false,
      graduateDocuments: false,
      studentId: true,
    })
    expect(studentFieldVisibility("graduated")).toEqual({
      level: false,
      graduationYear: true,
      graduateDocuments: true,
      studentId: false,
    })
  })
})
