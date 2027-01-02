"use client"

import { departmentsForFaculty, type FacultyConfig } from "@/school/campus"

export const EligibilityFields = ({
  faculties,
  selectedFaculties,
  selectedDepartments,
  onFacultiesChange,
  onDepartmentsChange,
}: {
  faculties: FacultyConfig[]
  selectedFaculties: string[]
  selectedDepartments: string[]
  onFacultiesChange: (next: string[]) => void
  onDepartmentsChange: (next: string[]) => void
}) => {
  const departmentOptions =
    selectedFaculties.length === 0
      ? departmentsForFaculty(faculties)
      : selectedFaculties.flatMap((faculty) => departmentsForFaculty(faculties, faculty))

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value]

  return (
    <div className="grid gap-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-[var(--color-heading)]">Eligible faculties</legend>
        <p className="type-help mb-2">Optional. Leave empty to allow every faculty.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {faculties.map((faculty) => (
            <label key={faculty.name} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectedFaculties.includes(faculty.name)}
                onChange={() => {
                  const next = toggle(selectedFaculties, faculty.name)
                  onFacultiesChange(next)
                  const allowed = new Set(
                    (next.length ? next : faculties.map((item) => item.name)).flatMap((name) =>
                      departmentsForFaculty(faculties, name),
                    ),
                  )
                  onDepartmentsChange(selectedDepartments.filter((department) => allowed.has(department)))
                }}
              />
              {faculty.name}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-[var(--color-heading)]">Eligible departments</legend>
        <p className="type-help mb-2">Optional. The list follows the faculties selected above.</p>
        <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">
          {departmentOptions.map((department) => (
            <label key={department} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectedDepartments.includes(department)}
                onChange={() => onDepartmentsChange(toggle(selectedDepartments, department))}
              />
              {department}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
