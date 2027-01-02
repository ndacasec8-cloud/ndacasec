"use client"

import { useState } from "react"
import { Search, X } from "lucide-react"
import { Field, Input } from "@/ui/field"
import { IconButton } from "@/ui/button"

export const SearchField = ({
  id = "query",
  name = "query",
  label = "Search",
  placeholder = "Search",
  defaultValue,
}: {
  id?: string
  name?: string
  label?: string
  placeholder?: string
  defaultValue?: string
}) => {
  const [value, setValue] = useState(defaultValue ?? "")
  return (
    <Field id={id} label={label}>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-foreground)]" aria-hidden="true" />
        <Input
          id={id}
          name={name}
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
          className="pr-11 pl-9"
        />
        {value ? (
          <IconButton
            label="Clear search"
            variant="ghost"
            className="absolute top-1/2 right-1 min-h-9 min-w-9 -translate-y-1/2"
            onClick={() => setValue("")}
          >
            <X size={14} aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>
    </Field>
  )
}
