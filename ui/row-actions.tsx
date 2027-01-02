"use client"

import { useEffect, useId, useRef, useState } from "react"
import { MoreHorizontal } from "lucide-react"
import { IconButton } from "@/ui/button"

export type RowAction = {
  label: string
  href?: string
  tone?: "default" | "danger"
  onClick?: () => void
}

export const RowActions = ({ label = "Row actions", items }: { label?: string; items: RowAction[] }) => {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={root} className="relative inline-flex">
      <IconButton
        label={label}
        variant="secondary"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
      >
        <MoreHorizontal size={16} aria-hidden="true" />
      </IconButton>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-20 mt-1 min-w-40 overflow-hidden rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] py-1 shadow-sm"
        >
          {items.map((item) =>
            item.href ? (
              <a
                key={item.label}
                role="menuitem"
                href={item.href}
                className={`block px-3 py-2 text-sm hover:bg-[var(--color-muted)] ${item.tone === "danger" ? "text-[var(--color-destructive)]" : "text-[var(--color-heading)]"}`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={`block w-full px-3 py-2 text-left text-sm hover:bg-[var(--color-muted)] ${item.tone === "danger" ? "text-[var(--color-destructive)]" : "text-[var(--color-heading)]"}`}
                onClick={() => {
                  setOpen(false)
                  item.onClick?.()
                }}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  )
}
