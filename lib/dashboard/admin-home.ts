import { db } from "@/lib/db"
import { currentRates } from "@/lib/study-fees"
import { STUDY_STAGES } from "@/lib/study-process"

/**
 * Everything the admin home shows, read from the real records. Nothing is made up: an empty business shows
 * empty charts. Days and months are counted in East Africa Time. The caller must have checked that the
 * person is an admin.
 */
const EAT = 3 * 3600000, DAY = 86400000
const eat = (d: Date) => new Date(d.getTime() + EAT)
const dayKey = (d: Date) => eat(d).toISOString().slice(0, 10)
const monthKey = (d: Date) => eat(d).toISOString().slice(0, 7)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const shortDay = (d: Date) => { const e = eat(d); return `${e.getUTCDate()} ${MONTHS[e.getUTCMonth()]}` }
const CLOSED = ["COMPLETED", "REJECTED", "CANCELLED"]

export type AdminHome = Awaited<ReturnType<typeof getAdminHome>>

export async function getAdminHome() {
  const now = new Date(), e = eat(now)
  const startOfMonth = (back: number) => new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() - back, 1) - EAT)
  const monthStart = startOfMonth(0), lastStart = startOfMonth(1), sixStart = startOfMonth(5)
  const lastSameDay = new Date(lastStart.getTime() + (now.getTime() - monthStart.getTime())) // the same number of days into last month
  const since = { createdAt: { gte: sixStart } }, created = { createdAt: true } as const

  const [
    userKinds, usersLately,
    studyStatus, studyDates, studyRecent, studyLevels,
    appStatus, appDates, appRecent, topOpps,
    visaStatus, visaDates, visaRecent,
    fxStatus, fxDates, fxRecent,
    feeStates, feesPaid, paymentsPending, paymentsRecent,
    late, programmesLive, universities, oldScholarship, rates,
  ] = await Promise.all([
    db.user.groupBy({ by: ["userTypes"], where: { role: "USER" }, _count: { _all: true } }),
    db.user.findMany({ where: { role: "USER", createdAt: { gte: lastStart } }, select: created }),
    db.studyApplication.groupBy({ by: ["status"], _count: { _all: true } }),
    db.studyApplication.findMany({ where: since, select: created }),
    db.studyApplication.findMany({ take: 6, orderBy: { createdAt: "desc" }, select: { id: true, fullName: true, degreeLevel: true, fieldOfStudy: true, status: true, createdAt: true } }),
    db.studyApplication.groupBy({ by: ["degreeLevel"], _count: { _all: true } }),
    db.application.groupBy({ by: ["status"], _count: { _all: true } }),
    db.application.findMany({ where: since, select: created }),
    db.application.findMany({ take: 6, orderBy: { createdAt: "desc" }, select: { id: true, status: true, createdAt: true, user: { select: { name: true } }, opportunity: { select: { title: true } } } }),
    db.application.groupBy({ by: ["opportunityId"], _count: { _all: true }, orderBy: { _count: { opportunityId: "desc" } }, take: 5 }),
    db.visaApplication.groupBy({ by: ["status"], _count: { _all: true } }),
    db.visaApplication.findMany({ where: since, select: created }),
    db.visaApplication.findMany({ take: 6, orderBy: { createdAt: "desc" }, select: { id: true, fullName: true, purpose: true, status: true, createdAt: true } }),
    db.exchangeRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    db.exchangeRequest.findMany({ where: { createdAt: { gte: lastStart } }, select: created }),
    db.exchangeRequest.findMany({ take: 6, orderBy: { createdAt: "desc" }, select: { id: true, fullName: true, amount: true, currency: true, direction: true, status: true, createdAt: true } }),
    db.applicationFee.groupBy({ by: ["status", "currency"], _sum: { amount: true }, _count: { _all: true } }),
    db.applicationFee.findMany({ where: { status: "PAID", paidAt: { gte: sixStart } }, select: { paidAt: true, paidTzs: true, amount: true, currency: true } }),
    db.payment.count({ where: { status: "PENDING" } }),
    db.payment.findMany({ take: 6, orderBy: { createdAt: "desc" }, select: { id: true, amount: true, status: true, description: true, provider: true, createdAt: true, user: { select: { name: true } } } }),
    Promise.all([db.application.count({ where: { slaBreached: true, status: { notIn: CLOSED } } }), db.studyApplication.count({ where: { slaBreached: true, status: { notIn: CLOSED } } }), db.visaApplication.count({ where: { slaBreached: true, status: { notIn: CLOSED } } })]),
    db.opportunity.count({ where: { isActive: true } }),
    db.university.count(),
    db.scholarshipApplication.count(),
    currentRates(),
  ])

  const sum = (rows: { _count: { _all: number } }[]) => rows.reduce((s, r) => s + r._count._all, 0)
  const of = (rows: { status: string; _count: { _all: number } }[], statuses: string[]) => rows.filter((r) => statuses.includes(r.status)).reduce((s, r) => s + r._count._all, 0)
  const between = (rows: { createdAt: Date }[], from: Date, to: Date) => rows.filter((r) => r.createdAt >= from && r.createdAt < to).length

  // People
  const kinds: Record<string, number> = {}
  for (const k of userKinds) {
    let first = "OTHER"
    try { first = (JSON.parse(k.userTypes || "[]") as string[])[0] ?? "OTHER" } catch { /* an old value */ }
    const name = first === "STUDENT" ? "Students" : first === "BUSINESS" ? "Business" : first === "JOB_SEEKER" ? "Job seekers" : "Other"
    kinds[name] = (kinds[name] ?? 0) + k._count._all
  }
  const users = sum(userKinds)

  // Money. A fee paid inside the site carries the TZS charged; one an admin recorded is in its own currency.
  const toTzs = (amount: number, currency: string) => { const r = currency === "USD" ? rates.USD : rates.RMB; return r ? amount * r : 0 }
  const feeTzs = (f: { paidTzs: number | null; amount: number; currency: string }) => (f.paidTzs != null ? { site: f.paidTzs, recorded: 0 } : { site: 0, recorded: toTzs(f.amount, f.currency) })
  const paidIn = (from: Date, to: Date) => feesPaid.filter((f) => f.paidAt && f.paidAt >= from && f.paidAt < to).reduce((s, f) => { const v = feeTzs(f); return s + v.site + v.recorded }, 0)
  const months = Array.from({ length: 6 }, (_, i) => {
    const start = startOfMonth(5 - i), key = monthKey(start), row = { month: MONTHS[eat(start).getUTCMonth()], site: 0, recorded: 0 }
    for (const f of feesPaid) if (f.paidAt && monthKey(f.paidAt) === key) { const v = feeTzs(f); row.site += v.site; row.recorded += v.recorded }
    return row
  })
  const due = { RMB: 0, USD: 0, lines: 0 }
  for (const f of feeStates) if (f.status === "DUE") { due.lines += f._count._all; if (f.currency === "USD") due.USD += f._sum.amount ?? 0; else due.RMB += f._sum.amount ?? 0 }
  const dueTzs = (due.RMB && !rates.RMB) || (due.USD && !rates.USD) ? null : toTzs(due.RMB, "RMB") + toTzs(due.USD, "USD")

  // The last 30 days, day by day
  const days: Record<string, { day: string; study: number; programme: number; visa: number }> = {}
  for (let i = 29; i >= 0; i--) { const d = new Date(now.getTime() - i * DAY); days[dayKey(d)] = { day: shortDay(d), study: 0, programme: 0, visa: 0 } }
  for (const r of studyDates) { const d = days[dayKey(r.createdAt)]; if (d) d.study++ }
  for (const r of appDates) { const d = days[dayKey(r.createdAt)]; if (d) d.programme++ }
  for (const r of visaDates) { const d = days[dayKey(r.createdAt)]; if (d) d.visa++ }

  const allDates = [...studyDates, ...appDates, ...visaDates]
  const far = new Date(8.64e15)
  const month = {
    users: [between(usersLately, monthStart, far), between(usersLately, lastStart, lastSameDay)],
    applications: [between(allDates, monthStart, far), between(allDates, lastStart, lastSameDay)],
    exchange: [between(fxDates, monthStart, far), between(fxDates, lastStart, lastSameDay)],
    fees: [paidIn(monthStart, far), paidIn(lastStart, lastSameDay)],
  }

  // What is waiting for the team
  const fxWaiting = fxStatus.filter((r) => !CLOSED.includes(r.status)).reduce((s, r) => s + r._count._all, 0)
  const attention = [
    { label: "New study applications to check", count: of(studyStatus, ["SUBMITTED"]), href: "/admin/study-applications" },
    { label: "New programme applications", count: of(appStatus, ["SUBMITTED"]), href: "/admin/applications" },
    { label: "New visa applications", count: of(visaStatus, ["SUBMITTED"]), href: "/admin/visa-applications" },
    { label: "Exchange requests waiting", count: fxWaiting, href: "/admin/exchange" },
    { label: "Applications past the reply time", count: late[0] + late[1] + late[2], href: "/admin/applications?sla=breached" },
    { label: "Fees students still have to pay", count: due.lines, href: "/admin/study-applications" },
    { label: "Mobile payments started and not finished", count: paymentsPending, href: "/admin/applications" },
  ].filter((a) => a.count > 0)

  const studyTotal = sum(studyStatus), appTotal = sum(appStatus), visaTotal = sum(visaStatus), fxTotal = sum(fxStatus)
  const staged = STUDY_STAGES.flatMap((s) => s.statuses)
  const pipeline = [
    ...STUDY_STAGES.map((s) => ({ label: s.adminLabel, value: of(studyStatus, s.statuses) })),
    { label: "Not continued", value: studyStatus.filter((r) => !staged.includes(r.status)).reduce((s, r) => s + r._count._all, 0) },
  ]
  const LEVEL: Record<string, string> = { BACHELOR: "Bachelor", MASTER: "Master", PHD: "PhD", LANGUAGE: "Language", SHORT: "Short course", CERTIFICATE: "Certificate" }
  const top = topOpps.length ? await db.opportunity.findMany({ where: { id: { in: topOpps.map((t) => t.opportunityId) } }, select: { id: true, title: true, organization: true } }) : []

  const words = (s: string) => { const t = s.replace(/_/g, " ").toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1) }
  const recent = [
    ...studyRecent.map((r) => ({ id: r.id, who: r.fullName, what: `Study · ${LEVEL[r.degreeLevel] ?? words(r.degreeLevel)} · ${r.fieldOfStudy}`, status: r.status, at: r.createdAt, href: `/admin/applications/${r.id}` })),
    ...appRecent.map((r) => ({ id: r.id, who: r.user.name ?? "No name", what: r.opportunity.title, status: r.status, at: r.createdAt, href: `/admin/applications/${r.id}` })),
    ...visaRecent.map((r) => ({ id: r.id, who: r.fullName, what: `Business visa · ${r.purpose}`, status: r.status, at: r.createdAt, href: `/admin/applications/${r.id}` })),
    ...fxRecent.map((r) => ({ id: r.id, who: r.fullName, what: `Exchange · ${r.amount.toLocaleString("en-US")} ${r.currency}`, status: r.status, at: r.createdAt, href: "/admin/exchange" })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 8).map((r) => ({ ...r, at: shortDay(r.at) }))

  return {
    attention, month, months, pipeline, recent,
    totals: { users, applications: studyTotal + appTotal + visaTotal + oldScholarship, programmesLive, universities },
    trend: Object.values(days),
    services: [
      { name: "Study applications", value: studyTotal }, { name: "Programme applications", value: appTotal + oldScholarship },
      { name: "Business visa", value: visaTotal }, { name: "Money exchange", value: fxTotal },
    ].filter((s) => s.value > 0),
    programmeStatus: appStatus.map((r) => ({ label: words(r.status), value: r._count._all })).sort((a, b) => b.value - a.value),
    levels: studyLevels.map((r) => ({ label: LEVEL[r.degreeLevel] ?? words(r.degreeLevel), value: r._count._all })).sort((a, b) => b.value - a.value),
    userKinds: Object.entries(kinds).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    topProgrammes: topOpps.map((t) => { const o = top.find((x) => x.id === t.opportunityId); return { id: t.opportunityId, title: o?.title ?? "Removed programme", organisation: o?.organization ?? "", count: t._count._all } }),
    money: { collected: month.fees[0], due, dueTzs, pendingPayments: paymentsPending, rates },
    payments: paymentsRecent.map((p) => ({ id: p.id, who: p.user.name ?? "No name", what: p.description ?? "Payment", provider: p.provider, amount: p.amount, status: p.status, at: shortDay(p.createdAt) })),
  }
}
