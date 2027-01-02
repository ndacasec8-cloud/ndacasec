import Link from "next/link"

export const PageBanner = ({ title, crumb }: { title: string; crumb: string }) => (
  <div className="bg-[var(--color-banner)] py-10 text-[var(--color-banner-text)]">
    <div className="mx-auto max-w-7xl px-4">
      <h1 className="ui-banner-title text-3xl font-bold text-[var(--color-banner-text)]">{title}</h1>
      <p className="mt-2 text-sm font-medium text-[var(--color-banner-text)]">
        <Link href="/" className="text-[var(--color-banner-text)] underline-offset-2 hover:underline">
          Home
        </Link>
        {" / "}
        {crumb}
      </p>
    </div>
  </div>
)
