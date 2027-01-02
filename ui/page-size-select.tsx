"use client"

import { Field, Select } from "@/ui/field"
import { PAGE_SIZE_OPTIONS } from "@/ui/pagination"

export const PageSizeSelect = ({ pageSize }: { pageSize: number }) => (
  <Field id="pageSize" label="Rows">
    <Select
      id="pageSize"
      name="pageSize"
      defaultValue={String(pageSize)}
      className="min-h-10 w-24"
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {PAGE_SIZE_OPTIONS.map((size) => (
        <option key={size} value={size}>
          {size}
        </option>
      ))}
    </Select>
  </Field>
)
