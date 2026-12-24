import { PublicNav } from "./public-nav"
import { PublicFooter } from "./public-footer"
import { archivo, instrument } from "@/lib/site-fonts"
import { SiteSky } from "./site-sky"
import { WhatsAppButton } from "./whatsapp"

/**
 * Chrome shared by every public page. `overHero` lets the header lie over a
 * full-screen picture at the top of the page.
 */
export function PublicShell({
  children,
  overHero = false,
}: {
  children: React.ReactNode
  overHero?: boolean
}) {
  return (
    <div className={`site ${archivo.variable} ${instrument.variable} isolate flex min-h-screen flex-col`}>
      <SiteSky />
      <PublicNav overHero={overHero} />
      <main className="flex-1">{children}</main>
      <PublicFooter />
      <WhatsAppButton />
      {/* room for the skyline at the end of every page */}
      <div data-skyline-view aria-hidden="true" className="site-sky-room" />
    </div>
  )
}

/** Page title: one bold line ending in a gold full stop, one quiet sentence. */
export function PublicPageHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: React.ReactNode
}) {
  return (
    <header className="site-wrap pb-7 pt-10 sm:pt-14">
      <h1 className="site-h1">
        {title}
        <span className="site-dot">.</span>
      </h1>
      {description && <p className="site-dim mt-3 max-w-xl text-[15px] leading-relaxed">{description}</p>}
      {children}
    </header>
  )
}

/** The one shape every "nothing here" message takes. */
export function PublicEmpty({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children?: React.ReactNode
}) {
  return (
    <div className="site-panel px-6 py-10 text-center">
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <p className="site-dim mx-auto mt-2 max-w-sm text-[14px] leading-relaxed">{text}</p>
      {children && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{children}</div>}
    </div>
  )
}
