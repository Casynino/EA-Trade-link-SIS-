"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { ArrowRight } from "lucide-react"
import { WhatsAppMark, WHATSAPP } from "./whatsapp"

const LINKS = [
  { href: "/programs", label: "Programmes" },
  { href: "/universities", label: "Universities" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/business", label: "Business" },
  { href: "/jobs", label: "Jobs" },
]

/**
 * EA Trade Link's name as it is drawn in the client's logo ("EA" over "Trade
 * Link"). Nino, 2026-12-24: the words only, no round link icon and no
 * "Company Limited". The browser tab icon is the letters "EA" on navy.
 */
export function Wordmark({ className = "", plain = false }: { className?: string; plain?: boolean }) {
  // `plain`: the name written in the site's own type, for the header only. Nino, 2026-12-24: the logo
  // up there was too big ("it can be as words as before, for here only").
  if (plain) return (
    <span className={`whitespace-nowrap text-[17px] font-extrabold tracking-tight ${className}`}
      style={{ fontFamily: "var(--font-archivo), ui-sans-serif, system-ui, sans-serif" }}>
      EA Trade Link<span className="site-dot">.</span>
    </span>
  )
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/words-light.png" alt="EA Trade Link" width={341} height={180} className={`block h-11 w-auto ${className}`} />
  )
}

/**
 * The public header. Over a full-screen hero it starts see-through and turns
 * solid once the visitor scrolls; on every other page it is solid from the top.
 * On a phone "Menu" opens a full night sheet that wipes down, with big numbered links (arranged like ORA's menu).
 */
export function PublicNav({ overHero = false }: { overHero?: boolean }) {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const isLoggedIn = status === "authenticated"
  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(session?.user?.role ?? "")
  const dashHref = isAdmin ? "/admin/dashboard" : "/dashboard"

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // The menu never stays open across a page change, and the page behind it does not scroll.
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    document.documentElement.style.overflow = "hidden"
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", esc)
    return () => { document.documentElement.style.overflow = ""; window.removeEventListener("keydown", esc) }
  }, [open])

  const solid = (!overHero || scrolled) && !open
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/")

  return (
    <>
    <header
      className={`${overHero ? "fixed" : "sticky"} inset-x-0 top-0 z-50 transition-colors duration-300`}
      style={{
        background: solid ? "rgba(5,8,20,0.72)" : "transparent",
        backdropFilter: solid ? "blur(18px)" : undefined,
        WebkitBackdropFilter: solid ? "blur(18px)" : undefined,
        borderBottom: `1px solid ${solid ? "var(--line)" : "transparent"}`,
        paddingTop: "env(safe-area-inset-top)",
      }}
    >
      <div className="site-wrap flex h-[60px] items-center justify-between gap-4">
        <Link href="/" aria-label="EA Trade Link home">
          <Wordmark plain />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className="text-[14px] font-medium transition-colors hover:text-[color:var(--ink)]"
              style={{ color: isActive(l.href) ? "var(--ink)" : "var(--dim)" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          {isLoggedIn ? (
            <Link href={dashHref} className="site-link mx-2 !text-[14px]">
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden px-3 text-[14px] font-medium transition-colors hover:text-[color:var(--ink)] sm:block"
                style={{ color: "var(--dim)" }}
              >
                Sign in
              </Link>
              <Link href="/apply-to-china" className="site-link mx-2 !text-[14px]">
                Apply
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="-mr-2.5 flex h-11 w-11 items-center justify-center lg:hidden"
          >
            {/* two lines that cross when the menu is open; no word beside them (Nino, 2026-12-24) */}
            <span className="relative block h-[9px] w-[22px]" aria-hidden>
              <span className={`absolute left-0 h-[1.5px] w-[22px] bg-current transition-all duration-300 ${open ? "top-1 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-[1.5px] w-[22px] bg-current transition-all duration-300 ${open ? "top-1 -rotate-45" : "top-2"}`} />
            </span>
          </button>
        </div>
      </div>

    </header>

      {open && (
        <div className="menu-sheet lg:hidden">
          <nav aria-label="Menu" className="flex flex-col">
            {[{ href: "/", label: "Home" }, ...LINKS].map((l, i) => {
              const on = l.href === "/" ? pathname === "/" : isActive(l.href)
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={on ? "page" : undefined}
                  className="site-rise flex items-baseline justify-between gap-4 border-b py-[14px]"
                  style={{ borderColor: "var(--line)", animationDelay: `${0.12 + i * 0.05}s` }}
                >
                  <span className="menu-name" style={{ color: on ? "var(--gold)" : "var(--ink)" }}>{l.label}</span>
                  <span className="text-[11px] font-semibold tabular-nums tracking-[0.14em]" style={{ color: "var(--gold)" }}>0{i + 1}</span>
                </Link>
              )
            })}
          </nav>

          <div className="site-rise mt-8 flex items-center justify-between" style={{ animationDelay: "0.5s" }}>
            <Link href={isLoggedIn ? dashHref : "/apply-to-china"} onClick={() => setOpen(false)} className="site-link !text-[17px]">
              {isLoggedIn ? "My dashboard" : "Apply now"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!isLoggedIn && (
              <Link href="/login" onClick={() => setOpen(false)} className="py-2 text-[15px] font-medium" style={{ color: "var(--dim)" }}>
                Sign in
              </Link>
            )}
          </div>

          <div className="site-rise mt-auto flex items-center justify-between gap-4 pt-10" style={{ animationDelay: "0.6s" }}>
            <p className="text-[12px]" style={{ color: "var(--dim)" }}>Study abroad · Business in China</p>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[13px] font-medium" style={{ color: "var(--ink)" }}>
              <WhatsAppMark className="h-4 w-4 text-[#25d366]" />
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </>
  )
}
