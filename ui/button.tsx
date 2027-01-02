import Link from "next/link"
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { cn } from "@/ui/cn"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string
  variant?: "primary" | "secondary" | "ghost" | "danger"
  children: ReactNode
}

const styles = {
  primary:
    "bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-button-hover)]",
  secondary:
    "bg-[var(--color-card)] text-[var(--color-foreground)] border border-[var(--color-border)] hover:bg-[var(--color-muted)]",
  danger: "bg-[var(--color-destructive)] text-white hover:opacity-95",
  ghost: "bg-transparent text-[var(--color-foreground)] hover:bg-[var(--color-muted)]",
}

export const Button = ({
  href,
  variant = "primary",
  className,
  children,
  ...props
}: ButtonProps) => {
  const classes = cn(
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius)] px-4 py-2 text-base font-semibold transition-opacity duration-200",
    styles[variant],
    className,
  )

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    )
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  )
}
