import Link from "next/link"
import { ArrowLeftRight, ArrowRight, Check, Factory, Plane, Search } from "lucide-react"
import { STUDY_STAGES } from "@/lib/study-process"
import { cn } from "@/lib/utils"
import { count, Empty, Panel, Pill, Rows, Stat, tzs } from "./kit"

export type UserHome = {
  kind: "STUDENT" | "BUSINESS"
  name: string
  /** The study application being worked on, and the step it has reached. */
  journey: { title: string; stage: number; stopped: boolean; href: string } | null
  stats: { label: string; value: number; note?: string }[]
  fees: { lines: { key: string; label: string; amount: number; currency: string }[]; totalTzs: number | null; href: string } | null
  items: { id: string; title: string; sub: string; status: string; at: string; href: string }[]
  late: number
  rates: { RMB: number | null; USD: number | null }
  picks: { id: string; title: string; org: string; tag: string }[]
  visaHref: string
}

const SERVICES = [
  { href: "", label: "Business visa", sub: "Invitation letter and visa for China", icon: Plane },
  { href: "/factory-visits", label: "Factory visits", sub: "Meet the makers of your goods", icon: Factory },
  { href: "/sourcing", label: "Product sourcing", sub: "We find the supplier and the price", icon: Search },
  { href: "/exchange", label: "Money exchange", sub: "TZS and RMB, both ways", icon: ArrowLeftRight },
]

/** The customer's home: where their file stands, what they owe, and what to do next. */
export function UserHomeView({ data }: { data: UserHome }) {
  const student = data.kind === "STUDENT", j = data.journey
  const stage = j ? STUDY_STAGES[j.stage] : null
  const line = student
    ? j ? (j.stopped ? "This application was not continued. You can start a new one any time." : stage!.desc)
        : "Send your certificate and your results. We check them, find the school for you and guide you to the visa."
    : "Business visa, factory visits, sourcing and money exchange between Tanzania and China, in one place."
  const main = student ? (j && !j.stopped ? { href: j.href, label: "Open my application" } : { href: "/apply-to-china", label: "Apply to study" }) : { href: data.visaHref, label: "Apply for a business visa" }
  const second = student ? { href: "/scholarships", label: "See programmes" } : { href: "/exchange", label: "Exchange money" }

  return (
    <div className="dash">
      <section className="dash-panel relative overflow-hidden p-5 sm:p-7">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 120% at 100% 0%, rgba(212,175,55,0.16), transparent 70%)" }} />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-[12.5px] text-white/50">{student ? "Your study file" : "Your business desk"}</p>
            <h1 className="dash-display mt-2 text-[30px] leading-[1.05] text-white sm:text-[40px]">Karibu, {data.name}<span className="text-[#d4af37]">.</span></h1>
            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-white/65">{line}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href={main.href} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#d4af37] px-5 text-[13.5px] font-semibold text-[#070b1c] hover:opacity-90">{main.label}<ArrowRight className="h-4 w-4" /></Link>
            <Link href={second.href} className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-[13.5px] font-semibold text-white hover:border-white/45">{second.label}</Link>
          </div>
        </div>
      </section>

      {data.late > 0 && (
        <Link href="/dashboard/applications" className="dash-panel flex items-center gap-3 px-4 py-3.5 hover:border-[#d4af37]/40">
          <span className="dash-num flex h-9 min-w-9 items-center justify-center rounded-full bg-[#d4af37]/15 px-2 text-[14px] text-[#ecd27a]">{data.late}</span>
          <span className="flex-1 text-[13.5px] leading-snug text-white/85">{data.late === 1 ? "One request is" : "Some requests are"} taking longer than usual. Our team is on it.</span>
          <ArrowRight className="h-4 w-4 shrink-0 text-white/35" />
        </Link>
      )}

      {/* The steps of a study application, with the one reached */}
      {j && !j.stopped && (
        <Panel title="Where your application is" note={j.title} href={j.href} link="Open">
          <ol className="grid gap-3 sm:grid-cols-5 sm:gap-2">
            {STUDY_STAGES.map((s, i) => {
              const done = i < j.stage, here = i === j.stage
              return (
                <li key={s.key} className="flex items-center gap-3 sm:block">
                  <div className="flex items-center sm:mb-2.5">
                    <span className={cn("dash-num flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px]", done ? "bg-[#d4af37] text-[#070b1c]" : here ? "bg-[#d4af37]/15 text-[#ecd27a] ring-1 ring-[#d4af37]" : "bg-white/[0.06] text-white/40")}>
                      {done ? <Check className="h-4 w-4" strokeWidth={2.6} /> : i + 1}
                    </span>
                    {i < STUDY_STAGES.length - 1 && <span className={cn("ml-2 hidden h-px flex-1 sm:block", done ? "bg-[#d4af37]/70" : "bg-white/10")} />}
                  </div>
                  <p className={cn("text-[13px] font-medium leading-snug", here ? "text-white" : done ? "text-white/70" : "text-white/40")}>{s.label}</p>
                </li>
              )
            })}
          </ol>
        </Panel>
      )}

      <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {data.stats.map((s) => <Stat key={s.label} label={s.label} value={count(s.value)} note={s.note} />)}
      </section>

      <div className="grid gap-3.5 xl:grid-cols-3 xl:gap-[18px]">
        <Panel title={student ? "My applications" : "My requests"} note="The latest first" href="/dashboard/applications" className="xl:col-span-2">
          <Rows empty={student ? "You have not applied yet. Start with your certificate and results." : "You have no request yet. Pick a service to start."}
            rows={data.items.map((r) => ({ key: r.id, href: r.href, title: r.title, sub: r.sub, right: <Pill status={r.status} />, far: r.at }))} />
        </Panel>

        <div className="grid content-start gap-3.5 xl:gap-[18px]">
          {data.fees && (
            <Panel title="Fees to pay" note="Pay in TZS with mobile money">
              <ul className="space-y-2.5">
                {data.fees.lines.map((f) => (
                  <li key={f.key} className="flex items-baseline justify-between gap-3 text-[13.5px]">
                    <span className="min-w-0 truncate text-white/75">{f.label}</span>
                    <span className="dash-num shrink-0 text-white">{f.currency} {count(f.amount)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t border-white/[0.08] pt-4">
                <p className="text-[12.5px] text-white/50">{data.fees.totalTzs == null ? "The TZS amount is shown when you pay" : "About, at today's rate"}</p>
                {data.fees.totalTzs != null && <p className="dash-num mt-1 text-[22px] leading-none text-white">{tzs(data.fees.totalTzs)}</p>}
                <Link href={data.fees.href} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#d4af37] text-[13.5px] font-semibold text-[#070b1c] hover:opacity-90">Pay now<ArrowRight className="h-4 w-4" /></Link>
              </div>
            </Panel>
          )}
          <Panel title="Rates today" href="/exchange" link="Exchange">
            {data.rates.RMB || data.rates.USD ? (
              <dl className="space-y-3">
                {data.rates.RMB && <div className="flex items-baseline justify-between"><dt className="text-[13.5px] text-white/65">1 RMB</dt><dd className="dash-num text-[18px] text-white">TZS {count(data.rates.RMB)}</dd></div>}
                {data.rates.USD && <div className="flex items-baseline justify-between"><dt className="text-[13.5px] text-white/65">1 USD</dt><dd className="dash-num text-[18px] text-white">TZS {count(data.rates.USD)}</dd></div>}
              </dl>
            ) : <Empty>The rates are not set yet.</Empty>}
          </Panel>
        </div>
      </div>

      {!student && (
        <Panel title="Services">
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {SERVICES.map((s) => (
              <li key={s.label}>
                <Link href={s.href || data.visaHref} className="flex h-full items-center gap-3 rounded-xl border border-white/[0.08] px-4 py-3.5 hover:border-[#d4af37]/40">
                  <s.icon className="h-[18px] w-[18px] shrink-0 text-[#e3c565]" strokeWidth={1.8} />
                  <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold text-white">{s.label}</span><span className="mt-0.5 block truncate text-[12px] text-white/50">{s.sub}</span></span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-white/30" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title={student ? "Programmes for you" : "Open for business"} note={student ? "Published by our team" : "Fairs, visits and trade events"} href={student ? "/scholarships" : "/business"}>
        {data.picks.length ? (
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {data.picks.map((p) => (
              <li key={p.id}>
                <Link href={`/opportunities/${p.id}`} className="flex h-full flex-col rounded-xl border border-white/[0.08] p-4 hover:border-[#d4af37]/40">
                  <span className="text-[11.5px] font-semibold text-[#e3c565]">{p.tag}</span>
                  <span className="mt-1.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-white">{p.title}</span>
                  <span className="mt-1 truncate text-[12px] text-white/50">{p.org}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty>Nothing is published for you right now.</Empty>}
      </Panel>
    </div>
  )
}
