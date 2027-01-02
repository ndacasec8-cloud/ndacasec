import type { ReactNode } from "react"

export const FactList = ({ facts }: { facts: { label: string; value: ReactNode }[] }) => (
  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    {facts.map((fact) => (
      <div key={fact.label} className="min-w-0">
        <dt className="type-label">{fact.label}</dt>
        <dd className="type-value mt-0.5 break-words">{fact.value || "Not provided"}</dd>
      </div>
    ))}
  </dl>
)
