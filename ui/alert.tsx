import type { ReactNode } from "react"

export const Alert = ({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success"
  children: ReactNode
}) => {
  const styles = {
    info: "border-[var(--color-border)] bg-[var(--color-card)]",
    error: "border-[var(--color-destructive)] bg-[var(--color-card)] text-[var(--color-destructive)]",
    success: "border-[var(--color-primary)] bg-[var(--color-card)]",
  }
  return (
    <div className={`rounded-[var(--radius)] border p-4 ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  )
}
