import { departmentsForFaculty, type FacultyConfig } from "@/school/campus"
import type { FilterToolbarField } from "@/ui/filter-toolbar"

export const facultyDepartmentFields = (input: {
  faculties: FacultyConfig[]
  departments: string[]
}): FilterToolbarField[] => [
  {
    key: "faculty",
    label: "Faculty",
    type: "select",
    emptyLabel: "All faculties",
    options: input.faculties.map((faculty) => ({ value: faculty.name, label: faculty.name })),
  },
  {
    key: "department",
    label: "Department",
    type: "select",
    emptyLabel: "All departments",
    options: input.departments.map((department) => ({ value: department, label: department })),
    optionsBy: {
      key: "faculty",
      groups: Object.fromEntries(
        input.faculties.map((faculty) => [
          faculty.name,
          departmentsForFaculty(input.faculties, faculty.name).map((department) => ({
            value: department,
            label: department,
          })),
        ]),
      ),
    },
  },
]
