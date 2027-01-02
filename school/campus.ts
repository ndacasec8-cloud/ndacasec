export type FacultyConfig = {
  name: string
  departments: string[]
}

export const flattenDepartments = (faculties: FacultyConfig[]): string[] => {
  const seen = new Set<string>()
  const departments: string[] = []
  for (const faculty of faculties) {
    for (const department of faculty.departments) {
      if (seen.has(department)) continue
      seen.add(department)
      departments.push(department)
    }
  }
  return departments
}

export const facultyForDepartment = (faculties: FacultyConfig[], department: string | null | undefined) => {
  if (!department) return null
  return faculties.find((faculty) => faculty.departments.includes(department))?.name ?? null
}

export const departmentsForFaculty = (faculties: FacultyConfig[], facultyName?: string | null) => {
  if (!facultyName) return flattenDepartments(faculties)
  return faculties.find((faculty) => faculty.name === facultyName)?.departments ?? []
}

export const departmentBelongsToFaculty = (
  faculties: FacultyConfig[],
  facultyName: string,
  department: string,
) => departmentsForFaculty(faculties, facultyName).includes(department)

export const normaliseFaculties = (
  faculties: FacultyConfig[] | undefined,
  legacyDepartments: string[] | undefined,
): FacultyConfig[] => {
  if (faculties?.length) {
    return faculties
      .map((faculty) => ({
        name: faculty.name.trim(),
        departments: faculty.departments.map((department) => department.trim()).filter(Boolean),
      }))
      .filter((faculty) => faculty.name && faculty.departments.length > 0)
  }
  const departments = (legacyDepartments ?? []).map((department) => department.trim()).filter(Boolean)
  return departments.length ? [{ name: "Campus departments", departments }] : []
}
