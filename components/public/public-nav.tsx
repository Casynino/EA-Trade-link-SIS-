"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { Menu, X } from "lucide-react"

const LINKS = [
  { href: "/programs", label: "Programmes" },
  { href: "/universities", label: "Universities" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/business", label: "Business" },
  { href: "/jobs", label: "Jobs" },
]

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`whitespace-nowrap text-[17px] font-extrabold tracking-tight ${className}`}
      style={{ fontFamily: "var(--font-archivo), ui-sans-serif, system-ui, sans-serif" }}
    >
      EA Trade Link<span className="site-dot">.</span>
    </span>
  )
}

/**
 * The public header. Over a full-screen hero it starts see-through and turns
 * solid once the visitor scrolls; on every other page it is solid from the top.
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

  // The menu never stays open across a page change.
  useEffect(() => setOpen(false), [pathname])

  const solid = !overHero || scrolled || open
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/")

  return (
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
          <Wordmark />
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
            className="-mr-2 flex h-11 w-11 items-center justify-center lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Phone menu: a slim card under the bar */}
      {open && (
        <div className="site-wrap pb-4 lg:hidden">
          <nav className="site-panel overflow-hidden" aria-label="Menu">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className="site-rule flex min-h-[50px] items-center justify-between px-4 text-[15px] font-medium first:border-t-0"
                style={{ color: isActive(l.href) ? "var(--gold)" : "var(--ink)" }}
              >
                {l.label}
              </Link>
            ))}
            {!isLoggedIn && (
              <Link
                href="/login"
                className="site-rule flex min-h-[50px] items-center px-4 text-[15px] font-medium sm:hidden"
                style={{ color: "var(--dim)" }}
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
