import { PublicNav } from "./public-nav"
import { PublicFooter } from "./public-footer"
import { PageBackground } from "@/components/ui/page-background"

/** Chrome shared by every public page: nav, background, footer. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col" style={{ background: "#05091a" }}>
      <PageBackground />
      <PublicNav />
      <main className="relative z-10 flex-1">{children}</main>
      <PublicFooter />
    </div>
  )
}

/** Standard page heading used across the browse pages. */
export function PublicPageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string
  title: string
  description?: string
  children?: React.ReactNode
}) {
  return (
    <header className="mx-auto max-w-7xl px-5 pb-8 pt-12 sm:px-6">
      {eyebrow && (
        <p
          className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: "#D4AF37" }}
        >
          {eyebrow}
        </p>
      )}
      <h1 className="text-3xl font-black leading-tight text-white sm:text-4xl">{title}</h1>
      {description && (
        <p
          className="mt-3 max-w-2xl text-[15px] leading-relaxed"
          style={{ color: "rgba(255,255,255,0.5)" }}
        >
          {description}
        </p>
      )}
      {children}
    </header>
  )
}
