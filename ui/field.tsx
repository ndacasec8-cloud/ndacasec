import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react"
import { cn } from "@/ui/cn"

type FieldProps = {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}

export const Field = ({ id, label, error, hint, children }: FieldProps) => (
  <div className="space-y-1">
    <label htmlFor={id} className="type-label mb-1 block">
      {label}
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

export const Input = ({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={cn(controlClass, className)} {...props} />
)

export const Textarea = ({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={cn(controlClass, "min-h-28", className)} {...props} />
)

export const Select = ({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={cn(controlClass, className)} {...props} />
)
