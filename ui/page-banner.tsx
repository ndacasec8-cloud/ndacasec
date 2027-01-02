import Link from "next/link"

export const PageBanner = ({ title, crumb }: { title: string; crumb: string }) => (
  <div className="bg-[var(--color-banner)] py-10 text-[var(--color-banner-text)]">
    <div className="mx-auto max-w-7xl px-4">
      <h1 className="text-3xl font-bold text-[var(--color-banner-text)]">{title}</h1>
      <p className="mt-2 text-sm text-[var(--color-banner-text)] opacity-90">
        <Link href="/" className="text-[var(--color-banner-text)] hover:underline">
          Home
        </Link>
        {" / "}
        {crumb}
      </p>
    </div>
  </div>
)
