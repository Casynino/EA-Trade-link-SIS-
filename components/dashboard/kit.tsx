import Link from "next/link"
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronRight, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { NotificationBell } from "@/components/layout/notification-bell"

/** The pieces the home pages are made of. Plain panels, numbers set large, no decoration. */

export const tzs = (n: number) => "TZS " + Math.round(n).toLocaleString("en-US")
export const count = (n: number) => n.toLocaleString("en-US")
/** Money in a narrow card: TZS 11.76M, TZS 840k. */
export const tzsShort = (n: number) => (n >= 1e6 ? `TZS ${+(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `TZS ${+(n / 1e3).toFixed(0)}k` : tzs(n))

/**
 * The banner at the top of every home page, built like ZELab's: one short greeting on the left, a
 * line under it, the business's own picture fading in from the right, and the bell as a small glass
 * button over the picture (a phone has its bell in the top bar). Only the colours are EA's.
 */
export function Hello({ name, line }: { name: string; line: string }) {
  const first = (name || "").trim().split(/\s+/)[0] || name
  return (
    <section className="relative z-10 rounded-2xl text-white ring-1 ring-white/10 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.10)]"
      style={{ background: "linear-gradient(120deg,#070b1c 0%,#0c1532 42%,#152350 72%,#1e2f6a 100%)" }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        <div className="absolute inset-0" style={{ background: "radial-gradient(600px 220px at 92% 60%, rgba(212,175,55,0.30), transparent 62%)" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(420px 150px at 50% -10%, rgba(212,175,55,0.16), transparent 70%)" }} />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <div className="absolute inset-y-0 right-0 w-[40%] opacity-40 sm:w-[38%] sm:opacity-75 lg:w-[34%] lg:opacity-95"
          style={{ WebkitMaskImage: "linear-gradient(to left,#000 20%,transparent)", maskImage: "linear-gradient(to left,#000 20%,transparent)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/app-banner.jpg" alt="" className="h-full w-full object-cover" />
        </div>
      </div>
      <div className="absolute right-4 top-4 z-10 hidden lg:block"><NotificationBell glass /></div>
      <div className="relative flex min-h-[5.5rem] min-w-0 flex-col justify-center px-5 py-4 text-left sm:min-h-[7rem] sm:px-7 sm:py-5">
        <h1 className="max-w-full truncate text-[1.65rem] leading-tight tracking-tight text-white sm:max-w-[60%] sm:text-3xl">
          <span className="font-normal text-white/70">Karibu,</span> <span className="font-semibold">{first}</span>
        </h1>
        <p className="mt-1 max-w-[68%] text-[12.5px] leading-snug text-white/60 sm:max-w-[60%] sm:text-sm">{line}</p>
      </div>
    </section>
  )
}
/** What needs a look, as one quiet list: a dot, the words, a figure, and the way in. */
const DOT = { act: "#d4af37", late: "#fb7185", go: "#34d399", plain: "rgba(255,255,255,0.45)" }
export function Alerts({ rows }: { rows: { key: string; href: string; label: string; value?: string; tone?: keyof typeof DOT }[] }) {
  if (!rows.length) return null
  return (
    <ul className="dash-panel divide-y divide-white/[0.06] overflow-hidden">
      {rows.map((r) => (
        <li key={r.key}>
          <Link href={r.href} className="flex min-h-[46px] items-center gap-3 px-4 py-2.5 text-[13.5px] transition-colors hover:bg-white/[0.035] sm:px-5">
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: DOT[r.tone ?? "act"] }} />
            <span className="min-w-0 flex-1 font-medium leading-snug text-white/90">{r.label}</span>
            {r.value && <span className="dash-num shrink-0 text-white">{r.value}</span>}
            <ChevronRight className="h-4 w-4 shrink-0 text-white/35" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** The name of a part of the page, in small capitals, with one line under it and a way on at the right. */
export function Heading({ title, note, href, link }: { title: string; note?: string; href?: string; link?: string }) {
  return (
    <div className="-mb-1 flex items-end justify-between gap-3 px-0.5 pt-1.5">
      <div className="min-w-0">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.05em] text-white/85 sm:text-[15px]">{title}</h2>
        {note && <p className="mt-0.5 hidden text-[12.5px] leading-snug text-white/50 sm:block">{note}</p>}
      </div>
      {href && <Link href={href} className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[12.5px] font-semibold text-[#e3c565] hover:text-[#f1d98a]">{link}<ArrowRight className="h-3.5 w-3.5" /></Link>}
    </div>
  )
}

export function Panel({ title, note, href, link = "View all", className, flush = false, children }: {
  title?: string; note?: string; href?: string; link?: string; className?: string; flush?: boolean; children: React.ReactNode
}) {
  return (
    <section className={cn("dash-panel flex min-w-0 flex-col overflow-hidden", className)}>
      {title && (
        <header className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-tight text-white">{title}</h2>
            {note && <p className="mt-1 text-[12.5px] leading-snug text-white/50">{note}</p>}
          </div>
          {href && (
            <Link href={href} className="flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-[#e3c565] hover:text-[#f1d98a]">
              {link}<ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </header>
      )}
      <div className={cn("min-w-0 flex-1", !flush && "p-4 sm:p-5")}>{children}</div>
    </section>
  )
}

export function Stat({ label, value, note, icon: Icon, href }: { label: string; value: string; note?: string; icon?: LucideIcon; href?: string }) {
  const body = (
    <div className={cn("dash-panel h-full p-3.5 transition-transform duration-200 ease-out sm:p-5", href ? "motion-safe:hover:-translate-y-1" : "motion-safe:hover:-translate-y-0.5")}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-white/60 sm:text-sm">{label}</p>
        {Icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d4af37]/[0.12] text-[#e3c565] ring-1 ring-inset ring-[#d4af37]/25 sm:h-10 sm:w-10">
            <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </span>
        )}
      </div>
      <p className="dash-num mt-2 text-base leading-snug text-white sm:mt-3 sm:text-xl xl:text-2xl">{value}</p>
      {note && <p className="mt-1 text-xs leading-snug text-white/45">{note}</p>}
    </div>
  )
  return href ? <Link href={href} className="block h-full">{body}</Link> : body
}

/** This period against the one before: a small chip with the change. */
export function Delta({ now, before }: { now: number; before: number }) {
  if (!now && !before) return <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-semibold text-white/45">no change</span>
  if (!before) return <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">new</span>
  const pct = Math.round(((now - before) / before) * 100), up = pct >= 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={cn("inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", up ? "bg-emerald-400/10 text-emerald-300" : "bg-rose-400/10 text-rose-300")}>
      <Icon className="h-3 w-3" />{Math.abs(pct)}%
    </span>
  )
}

export function Compare({ label, now, before, format = count }: { label: string; now: number; before: number; format?: (n: number) => string }) {
  return (
    <div className="dash-panel p-4 sm:p-5">
      <p className="text-[12.5px] font-medium text-white/55">{label}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <p className="dash-num text-[22px] leading-none text-white sm:text-[26px]">{format(now)}</p>
        <Delta now={now} before={before} />
      </div>
      <p className="mt-2 text-[12px] text-white/45">{format(before)} last month</p>
    </div>
  )
}

/** Rows of bars: how one total is split. */
export function Bars({ rows, colour = "#d4af37", empty = "Nothing yet." }: { rows: { label: string; value: number; note?: string; href?: string }[]; colour?: string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (!rows.some((r) => r.value)) return <Empty>{empty}</Empty>
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const row = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-white/75">{r.label}</span>
              <span className="dash-num shrink-0 text-white">{r.note ?? count(r.value)}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full rounded-full" style={{ width: `${Math.max(r.value ? 3 : 0, (r.value / max) * 100)}%`, background: colour }} />
            </div>
          </>
        )
        return <li key={r.label}>{r.href ? <Link href={r.href} className="block hover:opacity-85">{row}</Link> : row}</li>
      })}
    </ul>
  )
}

const TONE: Record<string, string> = {
  done: "bg-emerald-400/10 text-emerald-300", wait: "bg-sky-400/10 text-sky-300",
  act: "bg-[#d4af37]/15 text-[#ecd27a]", stop: "bg-rose-400/10 text-rose-300", plain: "bg-white/[0.07] text-white/60",
}
const TONE_OF: Record<string, string> = {
  ACCEPTED: "done", APPROVED: "done", COMPLETED: "done", PAID: "done", PAYMENT_COMPLETED: "done",
  SUBMITTED: "wait", UNDER_REVIEW: "wait", INTERESTED: "wait", APPLIED: "wait", PROCESSING: "wait", MATCHED: "wait", SHORTLISTED: "wait",
  DOCUMENTS_REQUIRED: "act", PAYMENT_PENDING: "act", PENDING: "act", DUE: "act",
  REJECTED: "stop", CANCELLED: "stop", FAILED: "stop", EXPIRED: "stop",
}
export const statusWords = (s: string) => { const t = s.replace(/_/g, " ").toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1) }
export function Pill({ status, label }: { status: string; label?: string }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold", TONE[TONE_OF[status] ?? "plain"])}>{label ?? statusWords(status)}</span>
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-[13px] text-white/45">{children}</p>
}

/** A list that reads as a table on wide screens and as stacked rows on a phone. */
export function Rows({ rows, empty }: { rows: { key: string; href?: string; title: string; sub?: string; right?: React.ReactNode; far?: string }[]; empty: string }) {
  if (!rows.length) return <Empty>{empty}</Empty>
  return (
    <ul className="-mx-2 divide-y divide-white/[0.06]">
      {rows.map((r) => {
        const row = (
          <div className="flex items-center gap-3 rounded-xl px-2 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium text-white">{r.title}</p>
              {r.sub && <p className="mt-0.5 truncate text-[12px] text-white/50">{r.sub}</p>}
            </div>
            {r.right}
            {r.far && <span className="hidden w-[64px] shrink-0 text-right text-[12px] text-white/45 sm:block">{r.far}</span>}
          </div>
        )
        return <li key={r.key}>{r.href ? <Link href={r.href} className="block rounded-xl hover:bg-white/[0.04]">{row}</Link> : row}</li>
      })}
    </ul>
  )
}

/**
 * A table: a quiet head in small capitals, hairlines between the rows. The first column carries the
 * name with a second line under it. On a phone the same rows stack, so nothing scrolls sideways.
 * Use it in a `flush` panel.
 */
export function Table({ head, rows, empty }: {
  head: string[]
  rows: { key: string; href?: string; title: string; sub?: string; phoneSub?: string; cells: React.ReactNode[]; right?: React.ReactNode; far?: string }[]
  empty: string
}) {
  if (!rows.length) return <div className="p-4 sm:p-5"><Empty>{empty}</Empty></div>
  return (
    <>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-left text-[13.5px]">
          <thead className="bg-white/[0.035]">
            <tr>{head.map((h, i) => <th key={h} className={cn("whitespace-nowrap px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45", i === head.length - 1 && i > 0 && "text-right")}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {rows.map((r) => (
              <tr key={r.key} className="transition-colors hover:bg-white/[0.035]">
                <td className="max-w-[22rem] px-5 py-3.5">
                  {r.href
                    ? <Link href={r.href} className="block truncate font-medium text-white hover:text-[#ecd27a]">{r.title}</Link>
                    : <p className="truncate font-medium text-white">{r.title}</p>}
                  {r.sub && <p className="mt-0.5 truncate text-[12px] text-white/45">{r.sub}</p>}
                </td>
                {r.cells.map((c, i) => <td key={i} className={cn("px-5 py-3.5 text-white/75", i === r.cells.length - 1 && "whitespace-nowrap text-right text-white/50")}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-1 sm:hidden">
        <Rows empty={empty} rows={rows.map((r) => ({ key: r.key, href: r.href, title: r.title, sub: r.phoneSub ?? r.sub, right: r.right, far: r.far }))} />
      </div>
    </>
  )
}
