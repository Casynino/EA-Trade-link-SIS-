import Link from "next/link"
import { ArrowRight, Building2, FileText, GraduationCap, Plus, Users } from "lucide-react"
import type { AdminHome } from "@/lib/dashboard/admin-home"
import { Bars, Compare, count, Empty, Panel, Pill, Rows, Stat, tzs, tzsShort } from "./kit"
import { Donut, MonthBars, TrendChart } from "./charts"

/** The admin's home: what is waiting, the money, and how the business is moving. Real records only. */
export function AdminHomeView({ name, data }: { name: string; data: AdminHome }) {
  const { attention, money, month, totals } = data
  const waiting = attention.reduce((s, a) => s + a.count, 0)
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Dar_es_Salaam" })

  return (
    <div className="dash">
      {/* Welcome */}
      <section className="dash-panel relative overflow-hidden p-5 sm:p-7">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 120% at 100% 0%, rgba(212,175,55,0.16), transparent 70%)" }} />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-[12.5px] text-white/50">{today}</p>
            <h1 className="dash-display mt-2 text-[30px] leading-[1.05] text-white sm:text-[40px]">Karibu, {name}<span className="text-[#d4af37]">.</span></h1>
            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-white/65">
              {waiting ? `${count(waiting)} ${waiting === 1 ? "thing is" : "things are"} waiting for you today.` : "Nothing is waiting for you right now."}
              {" "}{count(month.applications[0])} {month.applications[0] === 1 ? "application" : "applications"} came in this month.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/admin/applications" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#d4af37] px-5 text-[13.5px] font-semibold text-[#070b1c] hover:opacity-90">
              Open applications<ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/admin/scholarships/new" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-[13.5px] font-semibold text-white hover:border-white/45">
              <Plus className="h-4 w-4" />Add a programme
            </Link>
          </div>
        </div>
      </section>

      {/* Waiting for the team */}
      {attention.length > 0 && (
        <section className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {attention.map((a) => (
            <Link key={a.label} href={a.href} className="dash-panel flex items-center gap-3 px-4 py-3.5 transition-colors hover:border-[#d4af37]/40">
              <span className="dash-num flex h-9 min-w-9 items-center justify-center rounded-full bg-[#d4af37]/15 px-2 text-[14px] text-[#ecd27a]">{count(a.count)}</span>
              <span className="min-w-0 flex-1 text-[13.5px] font-medium leading-snug text-white/85">{a.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-white/35" />
            </Link>
          ))}
        </section>
      )}

      {/* The money */}
      <section className="dash-panel grid divide-y divide-white/[0.07] sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        <Cell label="Fees received this month" value={tzs(money.collected)} note="Paid in the site, plus payments you recorded at today's rate" />
        <Cell label="Fees still to be paid" value={money.dueTzs == null ? "Set the rates" : tzs(money.dueTzs)}
          note={money.due.lines ? `${count(money.due.lines)} ${money.due.lines === 1 ? "fee" : "fees"}: ${[money.due.RMB && `RMB ${count(money.due.RMB)}`, money.due.USD && `USD ${count(money.due.USD)}`].filter(Boolean).join(" and ")}` : "No fee is waiting"} />
        <Cell label="Rates today" value={money.rates.RMB ? `1 RMB = TZS ${count(money.rates.RMB)}` : "RMB rate not set"}
          note={money.rates.USD ? `1 USD = TZS ${count(money.rates.USD)}` : "USD rate not set"} href="/admin/exchange" />
        <Cell label="Payments not finished" value={count(money.pendingPayments)} note="Mobile money pushes the customer has not confirmed" />
      </section>

      {/* The business in four numbers */}
      <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <Stat label="Customers" value={count(totals.users)} note="People with an account" icon={Users} href="/admin/users" />
        <Stat label="Applications" value={count(totals.applications)} note="Study, programmes and visa" icon={FileText} href="/admin/applications" />
        <Stat label="Programmes open" value={count(totals.programmesLive)} note="Published for applicants" icon={GraduationCap} href="/admin/scholarships" />
        <Stat label="Universities" value={count(totals.universities)} note="In the catalogue" icon={Building2} href="/admin/universities" />
      </section>

      {/* This month against last month */}
      <section>
        <h2 className="mb-3 px-1 text-[13px] font-semibold text-white/60">This month so far, against the same days last month</h2>
        <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
          <Compare label="New customers" now={month.users[0]} before={month.users[1]} />
          <Compare label="New applications" now={month.applications[0]} before={month.applications[1]} />
          <Compare label="Exchange requests" now={month.exchange[0]} before={month.exchange[1]} />
          <Compare label="Fees received" now={month.fees[0]} before={month.fees[1]} format={tzsShort} />
        </div>
      </section>

      <div className="grid gap-3.5 xl:grid-cols-3 xl:gap-[18px]">
        <Panel title="Applications coming in" note="Each day of the last 30 days" className="xl:col-span-2">
          <TrendChart data={data.trend} empty="No application in the last 30 days."
            keys={[{ key: "study", label: "Study applications" }, { key: "programme", label: "Programme applications" }, { key: "visa", label: "Business visa" }]} />
        </Panel>
        <Panel title="What customers ask for" note="All requests, by service">
          <Donut data={data.services} label="requests" empty="No request yet." />
        </Panel>
      </div>

      <div className="grid gap-3.5 xl:grid-cols-2 xl:gap-[18px]">
        <Panel title="Where the students are" note="Study applications at each step of the process" href="/admin/study-applications">
          <Bars rows={data.pipeline} empty="No study application yet." />
        </Panel>
        <Panel title="Fees received" note="The last six months, in TZS">
          <MonthBars data={data.months} empty="No fee has been paid yet."
            keys={[{ key: "site", label: "Paid in the site" }, { key: "recorded", label: "Recorded by admin, at today's rate" }]} />
        </Panel>
      </div>

      <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3 xl:gap-[18px]">
        <Panel title="Levels students want" note="Study applications by level">
          <Bars rows={data.levels} colour="#7f9bff" empty="No study application yet." />
        </Panel>
        <Panel title="Programme applications" note="By where they stand" href="/admin/applications">
          <Bars rows={data.programmeStatus} colour="#5fc9b0" empty="No programme application yet." />
        </Panel>
        <Panel title="Who the customers are" className="md:col-span-2 xl:col-span-1">
          <Donut data={data.userKinds} label="customers" empty="No customer yet." />
        </Panel>
      </div>

      <div className="grid gap-3.5 xl:grid-cols-3 xl:gap-[18px]">
        <Panel title="Latest requests" note="Across every service" href="/admin/applications" className="xl:col-span-2">
          <Rows empty="No request yet." rows={data.recent.map((r) => ({ key: r.id, href: r.href, title: r.who, sub: r.what, right: <Pill status={r.status} />, far: r.at }))} />
        </Panel>
        <Panel title="Most wanted programmes" note="By number of applications" href="/admin/scholarships">
          {data.topProgrammes.length ? (
            <ol className="space-y-3.5">
              {data.topProgrammes.map((p, i) => (
                <li key={p.id} className="flex items-start gap-3">
                  <span className="dash-num mt-0.5 w-5 shrink-0 text-[13px] text-white/35">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-white">{p.title}</p>
                    {p.organisation && <p className="mt-0.5 truncate text-[12px] text-white/50">{p.organisation}</p>}
                  </div>
                  <span className="dash-num shrink-0 text-[14px] text-[#ecd27a]">{count(p.count)}</span>
                </li>
              ))}
            </ol>
          ) : <Empty>No programme has an application yet.</Empty>}
        </Panel>
      </div>

      <Panel title="Latest payments" note="Mobile money and card payments started in the site">
        <Rows empty="No payment has been started in the site yet."
          rows={data.payments.map((p) => ({ key: p.id, title: p.who, sub: [p.what, p.provider].filter(Boolean).join(" · "), far: p.at,
            right: <span className="flex items-center gap-3"><span className="dash-num text-[13.5px] text-white">{tzs(p.amount)}</span><Pill status={p.status} /></span> }))} />
      </Panel>
    </div>
  )
}

function Cell({ label, value, note, href }: { label: string; value: string; note: string; href?: string }) {
  const body = (
    <div className="h-full p-4 sm:p-5">
      <p className="text-[12.5px] font-medium text-white/55">{label}</p>
      <p className="dash-num mt-2 text-[19px] leading-tight text-white sm:text-[21px]">{value}</p>
      <p className="mt-1.5 text-[12px] leading-snug text-white/45">{note}</p>
    </div>
  )
  return href ? <Link href={href} className="block hover:bg-white/[0.03]">{body}</Link> : body
}
