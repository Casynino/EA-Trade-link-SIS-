import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { currentRates } from "@/lib/study-fees"
import { studyStageIndex } from "@/lib/study-process"
import { UserHomeView, type UserHome } from "@/components/dashboard/user-home"

export const dynamic = "force-dynamic"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const day = (d: Date) => { const e = new Date(d.getTime() + 3 * 3600000); return `${e.getUTCDate()} ${MONTHS[e.getUTCMonth()]}` }
const words = (s: string) => { const t = s.replace(/_/g, " ").toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1) }
const LEVEL: Record<string, string> = { BACHELOR: "Bachelor", MASTER: "Master", PHD: "PhD", LANGUAGE: "Language", SHORT: "Short course", CERTIFICATE: "Certificate" }
const DONE = ["ACCEPTED", "APPROVED", "COMPLETED"], STOPPED = ["REJECTED", "CANCELLED"]

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const user = await db.user.findUnique({ where: { id: session.user.id } })
  if (!user) redirect("/login")
  if (["ADMIN", "SUPER_ADMIN"].includes(user.role)) redirect("/admin/dashboard")

  let first = "STUDENT"
  try { first = (JSON.parse(user.userTypes || '["STUDENT"]') as string[])[0] ?? "STUDENT" } catch { /* an old value */ }
  const kind: UserHome["kind"] = first === "BUSINESS" ? "BUSINESS" : "STUDENT"
  const audience = first === "BUSINESS" ? "BUSINESS" : first === "JOB_SEEKER" ? "JOB_SEEKER" : "STUDENT"

  // Only this person's own records, each query scoped by their id.
  const [applications, study, visa, exchange, feesDue, rates, opportunities, visaOpp] = await Promise.all([
    db.application.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, slaBreached: true, createdAt: true, opportunity: { select: { title: true, organization: true, type: true } } } }),
    kind === "STUDENT" ? db.studyApplication.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, slaBreached: true, createdAt: true, degreeLevel: true, fieldOfStudy: true } }) : [],
    kind === "BUSINESS" ? db.visaApplication.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, slaBreached: true, createdAt: true, purpose: true } }) : [],
    db.exchangeRequest.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, createdAt: true, amount: true, currency: true } }),
    db.applicationFee.findMany({ where: { userId: user.id, status: "DUE" }, orderBy: { createdAt: "asc" }, select: { id: true, applicationId: true, label: true, amount: true, currency: true } }),
    currentRates(),
    db.opportunity.findMany({
      where: { isActive: true, OR: [{ targetAudience: { contains: audience } }, { targetAudience: { contains: "ALL" } }] },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }], take: 4, select: { id: true, title: true, organization: true, type: true },
    }),
    kind === "BUSINESS" ? db.opportunity.findFirst({ where: { isActive: true, type: "BUSINESS_VISA" }, orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }], select: { id: true } }) : null,
  ])

  const files = [...applications, ...study, ...visa]
  const inProgress = files.filter((a) => !DONE.includes(a.status) && !STOPPED.includes(a.status)).length
  const accepted = files.filter((a) => DONE.includes(a.status)).length

  // The study file being worked on: the newest general application, or the newest application to a published study programme.
  const followed = [
    ...study.map((s) => ({ id: s.id, status: s.status, at: s.createdAt, title: `${LEVEL[s.degreeLevel] ?? words(s.degreeLevel)} · ${s.fieldOfStudy}` })),
    ...applications.filter((a) => a.opportunity.type === "SCHOLARSHIP").map((a) => ({ id: a.id, status: a.status, at: a.createdAt, title: a.opportunity.title })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime())
  const current = followed.find((f) => !STOPPED.includes(f.status)) ?? followed[0]

  const toTzs = (amount: number, currency: string) => { const r = currency === "USD" ? rates.USD : rates.RMB; return r ? amount * r : null }
  const parts = feesDue.map((f) => toTzs(f.amount, f.currency))

  const items = [
    ...study.map((s) => ({ id: s.id, title: "Study application", sub: `${LEVEL[s.degreeLevel] ?? words(s.degreeLevel)} · ${s.fieldOfStudy}`, status: s.status, when: s.createdAt, href: `/dashboard/applications/${s.id}` })),
    ...applications.map((a) => ({ id: a.id, title: a.opportunity.title, sub: a.opportunity.organization, status: a.status, when: a.createdAt, href: `/dashboard/applications/${a.id}` })),
    ...visa.map((v) => ({ id: v.id, title: "Business visa", sub: v.purpose, status: v.status, when: v.createdAt, href: `/dashboard/applications/${v.id}` })),
    ...exchange.map((x) => ({ id: x.id, title: "Money exchange", sub: `${x.amount.toLocaleString("en-US")} ${x.currency}`, status: x.status, when: x.createdAt, href: "/exchange" })),
  ].sort((a, b) => b.when.getTime() - a.when.getTime()).slice(0, 6).map(({ when, ...r }) => ({ ...r, at: day(when) }))

  const data: UserHome = {
    kind,
    name: user.name?.split(" ")[0] ?? "there",
    journey: kind === "STUDENT" && current ? { title: current.title, stage: studyStageIndex(current.status), stopped: STOPPED.includes(current.status), href: `/dashboard/applications/${current.id}` } : null,
    stats: kind === "STUDENT"
      ? [{ label: "Applications", value: files.length }, { label: "In progress", value: inProgress }, { label: "Accepted", value: accepted }, { label: "Fees to pay", value: feesDue.length }]
      : [{ label: "Requests", value: files.length }, { label: "In progress", value: inProgress }, { label: "Approved", value: accepted }, { label: "Exchange requests", value: exchange.length }],
    fees: feesDue.length ? {
      lines: feesDue.map((f) => ({ key: f.id, label: f.label, amount: f.amount, currency: f.currency })),
      totalTzs: parts.some((p) => p == null) ? null : parts.reduce((s: number, p) => s + (p ?? 0), 0),
      href: `/dashboard/applications/${feesDue[0].applicationId}`,
    } : null,
    items,
    late: files.filter((a) => a.slaBreached && !DONE.includes(a.status) && !STOPPED.includes(a.status)).length,
    rates,
    picks: opportunities.map((o) => ({ id: o.id, title: o.title, org: o.organization, tag: words(o.type) })),
    visaHref: visaOpp ? `/apply/${visaOpp.id}` : "/apply-visa",
  }

  return <UserHomeView data={data} />
}
