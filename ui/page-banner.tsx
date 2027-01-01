import Link from "next/link"

export const PageBanner = ({ title, crumb }: { title: string; crumb: string }) => (
  <div className="bg-[var(--color-primary)] py-10 text-white">
    <div className="mx-auto max-w-7xl px-4">
      <h1 className="text-3xl font-bold text-white">{title}</h1>
      <p className="mt-2 text-sm text-white/90">
        <Link href="/" className="hover:text-white">
          Home
        </Link>
        {" / "}
        {crumb}
      </p>
    </div>
  </div>
)
