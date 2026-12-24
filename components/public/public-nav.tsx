"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { Globe2, ChevronDown, Menu, X, LayoutDashboard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { STUDY_LEVELS } from "@/lib/study-levels"

const BUSINESS_LINKS = [
  { href: "/business/visa",            label: "Business Visa",        desc: "Invitation letter and visa support" },
  { href: "/business/events",          label: "Canton Fair & Expos",  desc: "Trade fairs, exhibitions, conferences" },
  { href: "/business/factory-visits",  label: "Factory Visits",       desc: "Verified factory tours with an interpreter" },
  { href: "/business/sourcing",        label: "Product Sourcing",     desc: "We find and vet suppliers for you" },
]

export function PublicNav() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)

  const isLoggedIn = status === "authenticated"
  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(session?.user?.role ?? "")
  const dashHref = isAdmin ? "/admin/dashboard" : "/dashboard"

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href)

  const linkClass = (href: string) =>
    `transition-colors duration-200 ${
      isActive(href) ? "text-white" : "text-white/55 hover:text-white"
    }`

  return (
    <nav
      className="sticky top-0 z-50"
      style={{
        background: "rgba(5,9,26,0.88)",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
      }}
      onMouseLeave={() => setOpenMenu(null)}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl shadow-lg"
            style={{ background: "linear-gradient(135deg,#C8102E,#0F2557)" }}
          >
            <Globe2 className="h-5 w-5 text-white" />
          </div>
          <div className="leading-none">
            <p className="text-sm font-bold text-white">EA Trade Link</p>
            <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.35)" }}>
              Study Abroad &amp; China Business
            </p>
          </div>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-7 text-sm font-medium lg:flex">
          <Link href="/universities" className={linkClass("/universities")}>
            Universities
          </Link>

          {/* Programmes dropdown */}
          <div className="relative" onMouseEnter={() => setOpenMenu("programs")}>
            <Link
              href="/programs"
              className={`flex items-center gap-1 ${linkClass("/programs")}`}
            >
              Programmes
              <ChevronDown className="h-3.5 w-3.5" />
            </Link>
            {openMenu === "programs" && (
              <div
                className="absolute left-1/2 top-full w-64 -translate-x-1/2 pt-3"
                onMouseLeave={() => setOpenMenu(null)}
              >
                <div
                  className="overflow-hidden rounded-xl p-1.5 shadow-2xl"
                  style={{
                    background: "rgba(10,16,38,0.98)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    backdropFilter: "blur(18px)",
                  }}
                >
                  {STUDY_LEVELS.map((l) => {
                    const Icon = l.icon
                    return (
                      <Link
                        key={l.slug}
                        href={`/programs/${l.slug}`}
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-white/[0.07]"
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#D4AF37" }} />
                        <span>
                          <span className="block text-[13px] font-semibold text-white/90">{l.label}</span>
                          <span className="block text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>
                            {l.duration}
                          </span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <Link href="/scholarships" className={linkClass("/scholarships")}>
            Scholarships
          </Link>

          {/* Business dropdown */}
          <div className="relative" onMouseEnter={() => setOpenMenu("business")}>
            <Link
              href="/business"
              className={`flex items-center gap-1 ${linkClass("/business")}`}
            >
              Business
              <ChevronDown className="h-3.5 w-3.5" />
            </Link>
            {openMenu === "business" && (
              <div
                className="absolute left-1/2 top-full w-72 -translate-x-1/2 pt-3"
                onMouseLeave={() => setOpenMenu(null)}
              >
                <div
                  className="overflow-hidden rounded-xl p-1.5 shadow-2xl"
                  style={{
                    background: "rgba(10,16,38,0.98)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    backdropFilter: "blur(18px)",
                  }}
                >
                  {BUSINESS_LINKS.map((b) => (
                    <Link
                      key={b.href}
                      href={b.href}
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-white/[0.07]"
                    >
                      <span className="block text-[13px] font-semibold text-white/90">{b.label}</span>
                      <span className="block text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>
                        {b.desc}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Auth */}
        <div className="flex shrink-0 items-center gap-2">
          {isLoggedIn ? (
            <Button
              size="sm"
              asChild
              className="gap-1.5 font-semibold"
              style={{ background: "#D4AF37", color: "#05091a" }}
            >
              <Link href={dashHref}>
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="hidden text-white/60 hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                <Link href="/login">Sign in</Link>
              </Button>
              <Button
                size="sm"
                asChild
                className="font-semibold"
                style={{ background: "#D4AF37", color: "#05091a" }}
              >
                <Link href="/register">Get Started</Link>
              </Button>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      {mobileOpen && (
        <div
          className="lg:hidden"
          style={{ borderTop: "1px solid rgba(255,255,255,0.07)", background: "rgba(5,9,26,0.98)" }}
        >
          <div className="mx-auto max-w-7xl px-5 py-4 sm:px-6">
            <Link
              href="/universities"
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 text-sm font-semibold text-white/85"
            >
              Universities
            </Link>

            <p className="pt-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.3)" }}>
              Programmes
            </p>
            {STUDY_LEVELS.map((l) => (
              <Link
                key={l.slug}
                href={`/programs/${l.slug}`}
                onClick={() => setMobileOpen(false)}
                className="block py-2 pl-3 text-sm text-white/65"
              >
                {l.label}
              </Link>
            ))}

            <Link
              href="/scholarships"
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 pt-3 text-sm font-semibold text-white/85"
            >
              Scholarships
            </Link>

            <p className="pt-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.3)" }}>
              Business services
            </p>
            {BUSINESS_LINKS.map((b) => (
              <Link
                key={b.href}
                href={b.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 pl-3 text-sm text-white/65"
              >
                {b.label}
              </Link>
            ))}

            {!isLoggedIn && (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 text-sm font-semibold sm:hidden"
                style={{ color: "#D4AF37" }}
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
