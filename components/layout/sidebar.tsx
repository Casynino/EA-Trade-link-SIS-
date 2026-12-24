"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { ChevronDown, ChevronLeft, ChevronRight, LogOut, Search, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { activeHref, allLinks, navFor, type NavLink } from "./nav"

interface SidebarProps {
  /** Authoritative account type passed from the server layout, never stale */
  accountType: string // "STUDENT" | "BUSINESS" | "ADMIN"
  userName: string
  userRole: string // "USER" | "ADMIN" | "SUPER_ADMIN"
}

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]/60"
const LABEL = "pb-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/45"
const RAIL_KEY = "ea-rail-v2", FOLD_KEY = "ea-folds"

/**
 * The side panel on wide screens, the same for the admin, student and business portals. It is built
 * like ZELab's panel (Nino, 2026-12-24: "are you sure this is the same as ZELab"): a narrow floating
 * glass panel; the search is a line, not a box; the open page is marked by a small gold bar, not a
 * filled row; a group's pages hang off a thin line with a curved elbow; the fold button is a round
 * chip on the panel's own edge ("[" folds it, ⌘K searches); folded, every page is a round icon with
 * its name beside it on hover; at the foot the person's first name leads to the profile, with Sign
 * out under it. Only the colours (navy and gold) and the logo at the top are EA's own.
 */
export function Sidebar({ accountType, userName, userRole }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const nav = useMemo(() => navFor(accountType, userRole), [accountType, userRole])
  const active = activeHref(pathname, nav)
  const [rail, setRail] = useState(true) // folded to icons until the person opens it, as on ZELab
  const [query, setQuery] = useState("")
  const [folds, setFolds] = useState<Record<string, boolean>>({})
  const [hint, setHint] = useState<{ label: string; x: number; y: number } | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const focusAfterOpen = useRef(false)

  useEffect(() => {
    setRail(localStorage.getItem(RAIL_KEY) !== "0")
    try { setFolds(JSON.parse(localStorage.getItem(FOLD_KEY) || "{}")) } catch { /* a broken note is ignored */ }
  }, [])
  useEffect(() => setQuery(""), [pathname])
  const fold = (to: boolean) => { setRail(to); setHint(null); localStorage.setItem(RAIL_KEY, to ? "1" : "0") }
  const setGroup = (title: string, open: boolean) =>
    setFolds((f) => { const next = { ...f, [title]: open }; localStorage.setItem(FOLD_KEY, JSON.stringify(next)); return next })

  // ⌘K (Ctrl+K) reaches the search from anywhere; [ folds and unfolds the panel.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (rail) { focusAfterOpen.current = true; fold(false) } else { search.current?.focus(); search.current?.select() }
      } else if (e.key === "[" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) fold(!rail)
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [rail])
  useEffect(() => {
    if (!rail && focusAfterOpen.current) { focusAfterOpen.current = false; requestAnimationFrame(() => search.current?.focus()) }
  }, [rail])

  const q = query.trim().toLowerCase()
  const found = q ? allLinks(nav).filter((l) => l.label.toLowerCase().includes(q)) : null
  const firstName = (userName || "").trim().split(/\s+/)[0] || userName || "Account"
  const initials = (userName || "U").trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join("")
  const profile: string | undefined = "/profile" // every account has one
  const out = () => signOut({ callbackUrl: `${window.location.origin}/login` })

  const showHint = (target: EventTarget | null) => {
    const el = rail ? (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-hint]") : null
    if (!el) return setHint(null)
    const box = el.getBoundingClientRect()
    return setHint({ label: el.dataset.hint || "", x: box.right + 12, y: box.top + box.height / 2 })
  }

  const row = (l: NavLink, child = false) => {
    const on = l.href === active
    return (
      <li key={l.href}>
        <Link
          href={l.href}
          aria-current={on ? "page" : undefined}
          className={cn("relative flex items-center gap-3 rounded-lg px-3 text-[13px] transition-colors", FOCUS, child ? "py-1.5" : "py-2",
            on ? "side-on font-medium text-white" : "text-white/65 hover:text-white")}
        >
          <l.icon className={cn("shrink-0", child ? "size-4" : "h-[18px] w-[18px]", on ? "text-[#d4af37]" : "text-white/40")} />
          <span className="min-w-0 flex-1 truncate">{l.label}</span>
        </Link>
      </li>
    )
  }

  const full = (
    <div className="flex h-full min-h-0 flex-col">
      <Link href="/" aria-label="EA Trade Link home" className={cn("mx-4 mb-2 mt-5 block self-start rounded-md", FOCUS)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/words-light.png" alt="EA Trade Link" className="block h-11 w-auto" />
      </Link>

      {/* The search is a line, not a box */}
      <div className="px-3 pb-1.5">
        <label className="side-field flex items-center gap-2.5 px-3.5 py-2 text-sm text-white/45">
          <Search className="size-4 shrink-0" />
          <input
            ref={search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && found?.[0]) { e.preventDefault(); router.push(found[0].href); setQuery("") }
              else if (e.key === "Escape") { if (query) setQuery(""); else e.currentTarget.blur() }
            }}
            placeholder="Search pages"
            aria-label="Search pages"
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/45"
          />
          {query ? (
            <button type="button" onClick={() => { setQuery(""); search.current?.focus() }} className="grid size-5 shrink-0 place-items-center rounded-full text-white/45 hover:text-white">
              <X className="h-3.5 w-3.5" />
              <span className="sr-only">Clear search</span>
            </button>
          ) : (
            <kbd className="shrink-0 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white/45">⌘K</kbd>
          )}
        </label>
      </div>

      <nav aria-label="Navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-width:thin]">
        {found ? (
          found.length ? <ul className="mt-2 space-y-0.5">{found.map((l) => row(l))}</ul>
            : <p className="px-4 py-6 text-center text-sm text-white/45">No page matches that.</p>
        ) : (
          <>
            <p className={cn(LABEL, "px-4 pt-3")}>Main</p>
            <ul className="space-y-0.5">{nav.main.map((l) => row(l))}</ul>
            {nav.groups.map((g, i) => {
              const here = g.links.some((l) => l.href === active)
              const open = folds[g.title] ?? here
              return (
                <div key={g.title} className="mt-0.5">
                  {i === 0 && <p className={cn(LABEL, "px-4 pt-4")}>Workspace</p>}
                  <button
                    type="button"
                    onClick={() => setGroup(g.title, !open)}
                    aria-expanded={open}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors hover:text-white", FOCUS, here ? "text-white" : "text-white/65")}
                  >
                    <g.icon className={cn("h-[18px] w-[18px] shrink-0", here ? "text-[#d4af37]" : "text-white/40")} />
                    <span className="min-w-0 flex-1 truncate">{g.title}</span>
                    <ChevronDown className={cn("h-[15px] w-[15px] shrink-0 text-white/40 transition-transform duration-200", open && "rotate-180")} />
                  </button>
                  <div className={cn("grid transition-[grid-template-rows] duration-200 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                    <div className="overflow-hidden">
                      <ul className="side-tree ml-[1.7rem] mt-1 space-y-0.5 pb-1 pl-3.5">{g.links.map((l) => row(l, true))}</ul>
                    </div>
                  </div>
                </div>
              )
            })}
          </>
        )}
      </nav>

      {/* The person: the name is the way to the profile, Sign out under it */}
      <div className="shrink-0 px-3 pb-3">
        <div aria-hidden className="side-divider mb-2 w-full" />
        {profile ? (
          <Link href={profile} className={cn("flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-left", FOCUS)}>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{firstName}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-white/35" aria-hidden="true" />
          </Link>
        ) : (
          <p className="truncate px-4 py-2.5 text-sm font-semibold text-white">{firstName}</p>
        )}
        <div className="mt-1 px-1">
          <button type="button" onClick={out}
            className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300", FOCUS)}>
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </div>
    </div>
  )

  const railView = (
    <div className="flex min-h-0 flex-1 flex-col items-center">
      <Link href="/" aria-label="EA Trade Link home" className={cn("mb-2 mt-5 block rounded-md", FOCUS)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/ea-light.png" alt="EA" className="block h-[18px] w-auto" />
      </Link>
      <button type="button" data-hint="Search pages" onClick={() => { focusAfterOpen.current = true; fold(false) }}
        className={cn("mb-1 grid size-11 shrink-0 place-items-center rounded-full text-white/65 transition-colors hover:text-white", FOCUS)}>
        <Search className="h-[18px] w-[18px]" />
        <span className="sr-only">Search pages</span>
      </button>
      <nav aria-label="Navigation" className="flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[nav.main, ...nav.groups.map((g) => g.links)].map((links, i) => (
          <div key={i} className="flex w-full flex-col items-center">
            <div aria-hidden className="side-divider my-1.5 w-7" />
            {links.map((l) => {
              const on = l.href === active
              return (
                <Link key={l.href} href={l.href} data-hint={l.label} aria-current={on ? "page" : undefined}
                  className={cn("relative mb-0.5 grid size-10 shrink-0 place-items-center rounded-full transition-colors", FOCUS, on ? "side-on text-white" : "text-white/45 hover:text-white")}>
                  <l.icon className={cn("h-[17px] w-[17px]", on && "text-[#d4af37]")} />
                  <span className="sr-only">{l.label}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 flex-col items-center gap-1 self-stretch pb-3">
        <div aria-hidden className="side-divider mb-2 w-full" />
        {profile ? (
          <Link href={profile} data-hint={firstName} className={cn("grid size-10 place-items-center rounded-full text-xs font-semibold text-[#ecd27a]", FOCUS)}>
            {initials}
            <span className="sr-only">{firstName}: profile</span>
          </Link>
        ) : (
          <span data-hint={firstName} className="grid size-10 place-items-center rounded-full text-xs font-semibold text-[#ecd27a]">{initials}</span>
        )}
        <button type="button" data-hint="Sign out" onClick={out}
          className={cn("grid size-10 place-items-center rounded-full text-rose-400 transition-colors hover:text-rose-300", FOCUS)}>
          <LogOut className="h-[17px] w-[17px]" />
          <span className="sr-only">Sign out</span>
        </button>
      </div>
    </div>
  )

  return (
    <aside
      aria-label="Navigation"
      onPointerOver={(e) => showHint(e.target)}
      onPointerLeave={() => setHint(null)}
      onFocusCapture={(e) => showHint(e.target)}
      onBlurCapture={() => setHint(null)}
      className={cn("relative z-40 h-full shrink-0 py-3 pl-3 transition-[width] duration-300", rail ? "w-[calc(4.5rem+0.75rem)]" : "w-[calc(14rem+0.75rem)]")}
    >
      <div className={cn("side-panel flex flex-col", rail ? "max-h-full" : "h-full")}>{rail ? railView : full}</div>

      {/* Fold and unfold, on the panel's own edge */}
      <div className="group absolute -right-3.5 top-[2.4rem] z-10">
        <button type="button" onClick={() => fold(!rail)} aria-expanded={!rail}
          className="side-chip grid size-7 cursor-pointer place-items-center rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.45)] ring-1 ring-white/10 outline-none transition hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#d4af37]">
          {rail ? <ChevronRight className="h-[15px] w-[15px]" strokeWidth={2.5} /> : <ChevronLeft className="h-[15px] w-[15px]" strokeWidth={2.5} />}
          <span className="sr-only">{rail ? "Expand" : "Collapse"}</span>
        </button>
        <span className="side-chip pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold opacity-0 shadow-lg transition group-hover:opacity-100">
          {rail ? "Expand" : "Collapse"}
          <kbd className="ml-1 rounded bg-white/10 px-1 font-sans text-[10px] opacity-70">[</kbd>
        </span>
      </div>

      {hint ? (
        <span role="tooltip" style={{ left: hint.x, top: hint.y }}
          className="side-chip pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold shadow-lg">
          {hint.label}
        </span>
      ) : null}
    </aside>
  )
}
