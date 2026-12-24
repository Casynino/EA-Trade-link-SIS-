import Link from "next/link"
import { ArrowDownRight, ArrowRight, ArrowUpRight, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** The pieces the home pages are made of. Plain panels, numbers set large, no decoration. */

export const tzs = (n: number) => "TZS " + Math.round(n).toLocaleString("en-US")
export const count = (n: number) => n.toLocaleString("en-US")
/** Money in a narrow card: TZS 11.76M, TZS 840k. */
export const tzsShort = (n: number) => (n >= 1e6 ? `TZS ${+(n / 1e6).toFixed(2)}M` : n >= 1e4 ? `TZS ${+(n / 1e3).toFixed(0)}k` : tzs(n))

export function Panel({ title, note, href, link = "View all", className, children }: {
  title?: string; note?: string; href?: string; link?: string; className?: string; children: React.ReactNode
}) {
  return (
    <section className={cn("dash-panel flex min-w-0 flex-col p-4 sm:p-5", className)}>
      {title && (
        <header className="mb-4 flex items-start justify-between gap-3">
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
      {children}
    </section>
  )
}

export function Stat({ label, value, note, icon: Icon, href }: { label: string; value: string; note?: string; icon?: LucideIcon; href?: string }) {
  const body = (
    <div className={cn("dash-panel h-full p-4 sm:p-5", href && "transition-colors hover:border-white/20")}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-medium text-white/55">{label}</p>
        {Icon && <Icon className="h-4 w-4 shrink-0 text-white/30" strokeWidth={1.8} />}
      </div>
      <p className="dash-num mt-2 text-[26px] leading-none text-white sm:text-[30px]">{value}</p>
      {note && <p className="mt-2 text-[12px] leading-snug text-white/45">{note}</p>}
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
