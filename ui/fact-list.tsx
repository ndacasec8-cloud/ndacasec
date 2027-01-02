import type { ReactNode } from "react"

export const FactList = ({ facts }: { facts: { label: string; value: ReactNode }[] }) => (
  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
    {facts.map((fact) => (
      <div key={fact.label} className="min-w-0">
        <dt className="text-sm text-gray-600">{fact.label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-gray-900">{fact.value || "Not provided"}</dd>
      </div>
    ))}
  </dl>
)
