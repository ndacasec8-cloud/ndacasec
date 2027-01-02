import Link from "next/link"
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { cn } from "@/ui/cn"

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string
  variant?: ButtonVariant
  loading?: boolean
  children: ReactNode
}

const variantClass: Record<ButtonVariant, string> = {
  primary: "ui-button-primary",
  secondary: "ui-button-secondary",
  danger: "ui-button-danger",
  ghost: "ui-button-ghost",
}

export const Button = ({
  href,
  variant = "primary",
  loading = false,
  className,
  children,
  disabled,
  type,
  ...props
}: ButtonProps) => {
  const classes = cn("ui-button", variantClass[variant], className)
  const content = (
    <>
      {loading ? <span className="ui-spinner" aria-hidden="true" /> : null}
      {children}
    </>
  )

  if (href) {
    if (href.startsWith("mailto:") || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("/api/")) {
      return (
        <a href={href} className={classes} aria-disabled={disabled || loading || undefined}>
          {content}
        </a>
      )
    }
    return (
      <Link href={href} className={classes} aria-disabled={disabled || loading || undefined}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {content}
    </button>
  )
}

export const IconButton = ({
  label,
  variant = "secondary",
  loading = false,
  className,
  children,
  disabled,
  type,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  variant?: ButtonVariant
  loading?: boolean
  children: ReactNode
}) => (
  <button
    type={type ?? "button"}
    aria-label={label}
    title={label}
    className={cn("ui-button ui-button-icon", variantClass[variant], className)}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    {...props}
  >
    {loading ? <span className="ui-spinner" aria-hidden="true" /> : children}
  </button>
)
