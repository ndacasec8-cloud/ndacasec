import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react"
import { cn } from "@/ui/cn"

type FieldProps = {
  id: string
  label: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
}

export const Field = ({ id, label, error, hint, required = false, children }: FieldProps) => (
  <div className="space-y-1">
    <label htmlFor={id} className="type-label mb-1 block">
      {label}
      {required ? (
        <>
          <span className="text-[var(--color-destructive)]" aria-hidden="true">
            {" "}
            *
          </span>
          <span className="sr-only"> (required)</span>
        </>
      ) : null}
    </label>
    {children}
    {hint ? <p className="type-help">{hint}</p> : null}
    {error ? (
      <p id={`${id}-error`} className="text-xs text-[var(--color-destructive)]" role="alert">
        {error}
      </p>
    ) : null}
  </div>
)

const controlClass =
  "min-h-11 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-sm text-[var(--color-heading)] transition-colors duration-150 placeholder:text-[var(--color-foreground)] focus:border-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"

export const Input = ({ className, required, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={cn(controlClass, className)} required={required} aria-required={required || undefined} {...props} />
)

export const Textarea = ({ className, required, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={cn(controlClass, "min-h-28", className)} required={required} aria-required={required || undefined} {...props} />
)

export const Select = ({ className, required, ...props }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={cn(controlClass, className)} required={required} aria-required={required || undefined} {...props} />
)
