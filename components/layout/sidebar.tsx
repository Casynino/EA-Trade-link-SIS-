"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { ChevronDown, ChevronLeft, ChevronRight, LogOut, Search } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { activeHref, allLinks, navFor, type NavLink } from "./nav"

interface SidebarProps {
  /** Authoritative account type passed from the server layout, never stale */
  accountType: string // "STUDENT" | "BUSINESS" | "ADMIN"
  userName: string
  userRole: string // "USER" | "ADMIN" | "SUPER_ADMIN"
}

/**
 * The side panel on wide screens: a floating rounded panel with a page search (⌘K), the daily pages,
 * the rest folded by subject, and the person with Sign out at the foot. It folds to a rail of icons.
 */
export function Sidebar({ accountType, userName, userRole }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const nav = useMemo(() => navFor(accountType, userRole), [accountType, userRole])
  const active = activeHref(pathname, nav)
  const [rail, setRail] = useState(false)
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const search = useRef<HTMLInputElement>(null)

  useEffect(() => { setRail(localStorage.getItem("ea-rail") === "1") }, [])
  const fold = (to: boolean) => { setRail(to); localStorage.setItem("ea-rail", to ? "1" : "0") }

  // ⌘K (Ctrl+K) reaches the search from anywhere.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); fold(false); setTimeout(() => search.current?.focus(), 60)
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [])

  const q = query.trim().toLowerCase()
  const found = q ? allLinks(nav).filter((l) => l.label.toLowerCase().includes(q)) : []
  // A group is open when the person opened it, or when it holds the current page; all are open at first.
  const isOpen = (title: string, links: NavLink[]) => open[title] ?? (links.some((l) => l.href === active) || true)

  const row = (l: NavLink, child = false) => (
    <Link
      key={l.href}
      href={l.href}
      title={rail ? l.label : undefined}
      aria-current={l.href === active ? "page" : undefined}
      className={cn(
        "group flex h-10 items-center gap-3 rounded-xl text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#d4af37]/50",
        rail ? "justify-center px-0" : child ? "px-3" : "px-3",
        l.href === active ? "bg-[#d4af37]/[0.13] text-[#ecd27a]" : "text-white/60 hover:bg-white/[0.05] hover:text-white",
      )}
    >
      <l.icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.9} />
      {!rail && <span className="truncate">{l.label}</span>}
    </Link>
  )

  return (
    <aside className={cn("flex h-full shrink-0 flex-col p-3 pr-0 transition-[width] duration-300", rail ? "w-[84px]" : "w-[272px]")}>
      <div className="flex min-h-0 flex-1 flex-col rounded-[22px] border border-white/[0.1] bg-[#0b1126]/55 backdrop-blur-xl">
        {/* Name and fold */}
        <div className={cn("flex items-center gap-2 px-4 pb-3 pt-4", rail && "flex-col px-2")}>
          <Link href="/" aria-label="EA Trade Link home" className={cn("min-w-0 flex-1", rail && "flex-none")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={rail ? "/brand/ea-light.png" : "/brand/words-light.png"}
              alt="EA Trade Link"
              className={cn("block w-auto", rail ? "h-5" : "h-8")}
            />
          </Link>
          <button
            onClick={() => fold(!rail)}
            aria-label={rail ? "Open the menu" : "Fold the menu"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            {rail ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Search */}
        <div className="px-3 pb-2">
          {rail ? (
            <button onClick={() => { fold(false); setTimeout(() => search.current?.focus(), 60) }} aria-label="Search pages" title="Search pages"
              className="flex h-10 w-full items-center justify-center rounded-xl border border-white/[0.08] text-white/50 hover:text-white">
              <Search className="h-4 w-4" />
            </button>
          ) : (
            <label className="flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 focus-within:border-[#d4af37]/50">
              <Search className="h-4 w-4 shrink-0 text-white/40" />
              <input
                ref={search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && found[0]) { router.push(found[0].href); setQuery("") }
                  if (e.key === "Escape") { setQuery(""); search.current?.blur() }
                }}
                placeholder="Search pages"
                aria-label="Search pages"
                className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/35"
              />
              <kbd className="shrink-0 rounded-md border border-white/10 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-white/40">⌘K</kbd>
            </label>
          )}
        </div>

        {/* Pages */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          {q ? (
            found.length ? found.map((l) => row(l)) : <p className="px-3 py-3 text-[13px] text-white/40">No page with that name.</p>
          ) : (
            <>
              {!rail && <p className="px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/30">Main</p>}
              {nav.main.map((l) => row(l))}
              {!rail && <p className="px-3 pb-1 pt-4 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/30">Workspace</p>}
              {rail && <div className="mx-2 my-2 h-px bg-white/[0.08]" />}
              {nav.groups.map((g) => {
                const holds = g.links.some((l) => l.href === active)
                if (rail) {
                  return (
                    <button key={g.title} title={g.title} aria-label={g.title}
                      onClick={() => { fold(false); setOpen((o) => ({ ...o, [g.title]: true })) }}
                      className={cn("flex h-10 w-full items-center justify-center rounded-xl transition-colors", holds ? "bg-[#d4af37]/[0.13] text-[#ecd27a]" : "text-white/60 hover:bg-white/[0.05] hover:text-white")}>
                      <g.icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
                    </button>
                  )
                }
                const shown = isOpen(g.title, g.links)
                return (
                  <div key={g.title}>
                    <button
                      onClick={() => setOpen((o) => ({ ...o, [g.title]: !shown }))}
                      aria-expanded={shown}
                      className={cn("flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13.5px] font-semibold transition-colors hover:bg-white/[0.05]", holds ? "text-white" : "text-white/75")}
                    >
                      <g.icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.9} />
                      <span className="flex-1 truncate text-left">{g.title}</span>
                      <ChevronDown className={cn("h-4 w-4 text-white/35 transition-transform", !shown && "-rotate-90")} />
                    </button>
                    {shown && <div className="ml-[20px] mt-1 space-y-1 border-l border-white/[0.08] pl-2">{g.links.map((l) => row(l, true))}</div>}
                  </div>
                )
              })}
            </>
          )}
        </nav>

        {/* The person */}
        <div className={cn("flex items-center gap-2.5 border-t border-white/[0.08] p-3", rail && "flex-col")}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d4af37]/15 text-[13px] font-bold text-[#ecd27a]">
            {(userName || "U").charAt(0).toUpperCase()}
          </div>
          {!rail && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-semibold text-white">{userName}</p>
              <p className="text-[11px] text-white/45">{nav.kind}</p>
            </div>
          )}
          <button
            onClick={() => signOut({ callbackUrl: `${window.location.origin}/login` })}
            title="Sign out" aria-label="Sign out"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
