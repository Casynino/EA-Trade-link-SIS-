import Link from "next/link"
import { Building2, FileText, GraduationCap, Users } from "lucide-react"
import type { AdminHome } from "@/lib/dashboard/admin-home"
import { Alerts, Bars, Compare, count, Empty, Heading, Hello, Panel, Pill, Stat, Table, tzs, tzsShort } from "./kit"
import { Donut, MonthBars, TrendChart } from "./charts"

/** The admin's home: what is waiting, the money, and how the business is moving. Real records only. */
export function AdminHomeView({ name, data }: { name: string; data: AdminHome }) {
  const { attention, money, month, totals } = data
  const waiting = attention.reduce((s, a) => s + a.count, 0)

  return (
    <div className="dash">
      <Hello name={name} line={`${waiting ? `${count(waiting)} ${waiting === 1 ? "thing is" : "things are"} waiting for you today.` : "Nothing is waiting for you right now."} ${count(month.applications[0])} ${month.applications[0] === 1 ? "application" : "applications"} came in this month.`} />

      {/* Waiting for the team */}
      <Alerts rows={attention.map((a) => ({ key: a.label, href: a.href, label: a.label, value: count(a.count) }))} />

      {/* The money */}
      <Heading title="Money" note="Fees in TZS, at today's rates." href="/admin/exchange" link="Money exchange" />
      <section className="dash-panel grid grid-cols-2 overflow-hidden xl:grid-cols-4 [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(odd)]:border-r [&>*]:border-white/[0.07] xl:[&>*:not(:last-child)]:border-r xl:[&>*]:border-b-0">
        <Cell label="Fees received this month" value={tzs(money.collected)} note="Paid in the site, plus payments you recorded at today's rate" />
        <Cell label="Fees still to be paid" value={money.dueTzs == null ? "Set the rates" : tzs(money.dueTzs)}
          note={money.due.lines ? `${count(money.due.lines)} ${money.due.lines === 1 ? "fee" : "fees"}: ${[money.due.RMB && `RMB ${count(money.due.RMB)}`, money.due.USD && `USD ${count(money.due.USD)}`].filter(Boolean).join(" and ")}` : "No fee is waiting"} />
        <Cell label="Rates today" value={money.rates.RMB ? `1 RMB = TZS ${count(money.rates.RMB)}` : "RMB rate not set"}
          note={money.rates.USD ? `1 USD = TZS ${count(money.rates.USD)}` : "USD rate not set"} href="/admin/exchange" />
        <Cell label="Payments not finished" value={count(money.pendingPayments)} note="Mobile money pushes the customer has not confirmed" />
      </section>

      {/* The business in four numbers */}
      <Heading title="The business" note="Everything in the system, to date." href="/admin/scholarships/new" link="Add a programme" />
      <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <Stat label="Customers" value={count(totals.users)} note="People with an account" icon={Users} href="/admin/users" />
        <Stat label="Applications" value={count(totals.applications)} note="Study, programmes and visa" icon={FileText} href="/admin/applications" />
        <Stat label="Programmes open" value={count(totals.programmesLive)} note="Published for applicants" icon={GraduationCap} href="/admin/scholarships" />
        <Stat label="Universities" value={count(totals.universities)} note="In the catalogue" icon={Building2} href="/admin/universities" />
      </section>

      {/* This month against last month */}
      <Heading title="This month · against last month" note="So far, against the same days of last month." href="/admin/applications" link="Open applications" />
      <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <Compare label="New customers" now={month.users[0]} before={month.users[1]} />
        <Compare label="New applications" now={month.applications[0]} before={month.applications[1]} />
        <Compare label="Exchange requests" now={month.exchange[0]} before={month.exchange[1]} />
        <Compare label="Fees received" now={month.fees[0]} before={month.fees[1]} format={tzsShort} />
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
        <Panel title="Latest requests" note="Across every service" href="/admin/applications" className="xl:col-span-2" flush>
          <Table empty="No request yet." head={["Customer", "Request", "Status", "Date"]}
            rows={data.recent.map((r) => ({ key: r.id, href: r.href, title: r.who, phoneSub: r.what, cells: [r.what, <Pill key="s" status={r.status} />, r.at], right: <Pill status={r.status} />, far: r.at }))} />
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

      <Panel title="Latest payments" note="Mobile money and card payments started in the site" flush>
        <Table empty="No payment has been started in the site yet." head={["Customer", "For", "Amount", "Status", "Date"]}
          rows={data.payments.map((p) => ({ key: p.id, title: p.who, sub: p.provider || undefined, phoneSub: [p.what, p.provider].filter(Boolean).join(" · "), far: p.at,
            cells: [p.what, <span key="a" className="dash-num whitespace-nowrap text-white">{tzs(p.amount)}</span>, <Pill key="s" status={p.status} />, p.at],
            right: <span className="flex items-center gap-3"><span className="dash-num text-[13.5px] text-white">{tzs(p.amount)}</span><Pill status={p.status} /></span> }))} />
      </Panel>
    </div>
  )
}

function Cell({ label, value, note, href }: { label: string; value: string; note: string; href?: string }) {
  const body = (
    <div className="h-full p-3.5 sm:p-5">
      <p className="text-[12px] font-medium text-white/55 sm:text-[12.5px]">{label}</p>
      <p className="dash-num mt-1.5 text-[15px] leading-tight text-white sm:mt-2 sm:text-[21px]">{value}</p>
      <p className="mt-1.5 text-[12px] leading-snug text-white/45">{note}</p>
    </div>
  )
  return href ? <Link href={href} className="block hover:bg-white/[0.03]">{body}</Link> : <div>{body}</div>
}
