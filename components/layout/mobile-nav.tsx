"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { LogOut, Menu, X } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { activeHref, navFor, type NavLink } from "./nav"

interface MobileNavProps {
  accountType: string
  userRole: string
  userName?: string
}

/**
 * Phones and small tablets: four pages in a bar at the foot, and More, which opens a sheet with every page
 * and Sign out. Thumb-sized targets (56px), and the bar clears the home indicator.
 */
export function MobileNav({ accountType, userRole, userName = "" }: MobileNavProps) {
  const pathname = usePathname()
  const nav = useMemo(() => navFor(accountType, userRole), [accountType, userRole])
  const active = activeHref(pathname, nav)
  const [more, setMore] = useState(false)
  useEffect(() => { setMore(false) }, [pathname])
  useEffect(() => {
    if (!more) return
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMore(false)
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [more])

  const inBar = nav.phone.some((l) => l.href === active)
  const sheetRow = (l: NavLink) => (
    <Link key={l.href} href={l.href}
      className={cn("flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium", l.href === active ? "bg-[#d4af37]/[0.13] text-[#ecd27a]" : "text-white/75 active:bg-white/[0.06]")}>
      <l.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
      {l.label}
    </Link>
  )

  return (
    <>
      {more && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button aria-label="Close the menu" className="absolute inset-0 bg-[#03050d]/70" onClick={() => setMore(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-[26px] border-t border-white/10 bg-[#0b1126] px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />
            <div className="mb-2 flex items-center gap-3 px-1">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d4af37]/15 text-sm font-bold text-[#ecd27a]">{(userName || "U").charAt(0).toUpperCase()}</div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[15px] font-semibold text-white">{userName || "Account"}</p>
                <p className="text-xs text-white/45">{nav.kind}</p>
              </div>
              <button onClick={() => setMore(false)} aria-label="Close the menu" className="flex h-10 w-10 items-center justify-center rounded-full text-white/60 active:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-1">{nav.main.map(sheetRow)}</div>
            {nav.groups.map((g) => (
              <div key={g.title}>
                <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/35">{g.title}</p>
                <div className="space-y-1">{g.links.map(sheetRow)}</div>
              </div>
            ))}
            <button onClick={() => signOut({ callbackUrl: `${window.location.origin}/login` })}
              className="mt-4 flex h-12 w-full items-center gap-3 rounded-xl border border-white/10 px-3 text-[15px] font-medium text-white/75 active:bg-white/[0.06]">
              <LogOut className="h-[18px] w-[18px]" strokeWidth={1.9} />Sign out
            </button>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#080d20]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex h-14 max-w-xl items-stretch">
          {nav.phone.map((l) => {
            const on = l.href === active
            return (
              <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}
                className={cn("flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-semibold", on ? "text-[#ecd27a]" : "text-white/45")}>
                <l.icon className="h-5 w-5" strokeWidth={on ? 2.2 : 1.8} />
                {l.label}
              </Link>
            )
          })}
          <button onClick={() => setMore(true)} aria-label="More pages"
            className={cn("flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-semibold", !inBar || more ? "text-[#ecd27a]" : "text-white/45")}>
            <Menu className="h-5 w-5" strokeWidth={1.8} />More
          </button>
        </div>
      </nav>
    </>
  )
}
