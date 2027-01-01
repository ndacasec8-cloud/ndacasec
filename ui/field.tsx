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
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
      {label}
    </label>
    {children}
    {hint ? <p className="text-sm text-[var(--color-secondary)]">{hint}</p> : null}
    {error ? (
      <p id={`${id}-error`} className="text-sm text-[var(--color-destructive)]" role="alert">
        {error}
      </p>
    ) : null}
  </div>
)

const controlClass =
  "min-h-11 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"

export const Input = ({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={cn(controlClass, className)} {...props} />
)

export const Textarea = ({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={cn(controlClass, "min-h-28", className)} {...props} />
)

export const Select = ({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={cn(controlClass, className)} {...props} />
)
