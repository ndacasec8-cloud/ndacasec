import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { uploadedLogo } from "@/server/customiser/document"
import { getDraftDocument } from "@/server/services/overlay"
import { BrandLogo } from "@/ui/brand-logo"
import { DraftThemeStyle } from "@/ui/draft-theme-style"

const VIEWS = ["home", "login", "signup", "dashboard"] as const

export default async function CustomiserPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  await requirePagePermission("settings.write")
  const document = await getDraftDocument()
  const params = await searchParams
  const view = VIEWS.includes(params.view as (typeof VIEWS)[number]) ? params.view : "home"
  const logo = uploadedLogo(document.identity)
  const slide = document.home.slides[0]

  return (
    <div className="min-h-dvh bg-[var(--color-background)] text-[var(--color-foreground)]">
      <DraftThemeStyle document={document} />
      <p className="bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-950">
        Draft preview. Visitors still see the published site.{" "}
        <Link href="/system/customiser" className="underline">Back to the customiser</Link>
      </p>
      {view === "home" ? (
        <>
          <header className="bg-[var(--color-header)] px-4 py-4 text-[var(--color-header-text)]">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {logo ? <BrandLogo logo={logo} logoStyle={document.identity.logoStyle} /> : <span className="font-black">{document.identity.shortName}</span>}
                {document.identity.showCentreName ? (
                  <span>
                    <span className="block text-lg font-extrabold">{document.identity.centreName}</span>
                    <span className="block text-sm opacity-80">{document.identity.schoolName}</span>
                  </span>
                ) : null}
              </div>
              <span className="rounded-md bg-[var(--color-header-button)] px-4 py-2 text-sm font-bold text-[var(--color-header-button-text)]">Login</span>
            </div>
            <nav className="mx-auto mt-3 flex max-w-5xl flex-wrap gap-1" aria-label="Preview">
              {document.nav.map((item, index) => (
                <span
                  key={`${item.href}-${item.label}`}
                  className={`rounded-lg px-3 py-2 text-sm font-bold ${index === 0 ? "bg-[var(--color-header-active)] text-[var(--color-header-active-text)]" : "hover:bg-[var(--color-header-hover)] hover:text-[var(--color-header-hover-text)]"}`}
                >
                  {item.label}
                </span>
              ))}
            </nav>
          </header>
          <section
            className="bg-cover bg-center px-6 py-16"
            style={{
              backgroundColor: document.theme.bannerBackground,
              color: document.theme.bannerText,
              backgroundImage: slide?.image ? `url('${slide.image}')` : undefined,
            }}
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em]">{slide?.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-black">{slide?.title}</h1>
            <p className="mt-2 max-w-2xl">{slide?.body}</p>
          </section>
          <footer className="px-6 py-10" style={{ background: document.theme.footer, color: document.theme.footerMuted }}>
            <p className="font-semibold">{document.identity.centreName}</p>
            <p className="mt-2 max-w-2xl text-sm">{document.pages.footerText}</p>
          </footer>
        </>
      ) : null}
      {view === "login" || view === "signup" ? (
        <div className="flex min-h-[70dvh] items-center justify-center p-4" style={{ background: `linear-gradient(135deg, ${document.theme.primary}, ${document.theme.primaryDark})` }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
            {logo ? <div className="mb-4 flex justify-center"><BrandLogo logo={logo} logoStyle={document.identity.logoStyle} /></div> : null}
            <h1 className="text-center text-2xl font-bold" style={{ color: document.theme.heading }}>
              {view === "login" ? document.auth.loginTitle : document.auth.registerTitle}
            </h1>
            <p className="mt-2 text-center text-gray-600">
              {view === "login" ? document.auth.loginSubtitle : document.auth.registerSubtitle}
            </p>
          </div>
        </div>
      ) : null}
      {view === "dashboard" ? (
        <div className="flex min-h-[70dvh]">
          <aside className="w-64 p-5 text-white" style={{ background: document.theme.sidebar }}>
            {logo ? <BrandLogo logo={logo} logoStyle={document.identity.logoStyle} size="sm" /> : null}
            <p className="mt-3 font-semibold">{document.portalTitles.system_admin}</p>
          </aside>
          <main className="flex-1 p-6">
            <h1 className="text-xl font-bold" style={{ color: document.theme.heading }}>{document.dashboardTitles.system_admin}</h1>
            <p className="mt-2">This dashboard preview uses the saved draft.</p>
          </main>
        </div>
      ) : null}
    </div>
  )
}
