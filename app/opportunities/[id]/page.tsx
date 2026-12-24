import { db } from "@/lib/db"
import { auth } from "@/lib/auth"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import { TYPE_CONFIG } from "@/lib/opp-types"
import { levelLabel } from "@/lib/study-levels"
import { FUNDING_TYPE_META } from "@/types/scholarship"
import type { ScholarshipFundingType } from "@/types/scholarship"
import { parseFinancialModel, hasFinancialContent, FUNDING_TYPE_META as FM_META } from "@/lib/financial-model"
import type { FinancialModel } from "@/lib/financial-model"
import { canApplyForOpp, requiredRoleForOpp } from "@/lib/opp-access"
import { WrongRoleBlock } from "@/components/wrong-role-block"
import { PublicShell } from "@/components/public/public-shell"

const DOCS_REQUIRED: Record<string, string[]> = {
  SCHOLARSHIP:      ["Valid Passport (6+ months)", "Academic Transcripts", "High School / Degree Certificate", "Personal Statement", "Medical Certificate", "2x Passport Photos"],
  JOB:              ["Valid Passport", "CV / Resume", "Work Experience Letters", "Certificates / Diplomas", "Medical Certificate"],
  BUSINESS_VISA:    ["Valid Passport (6+ months)", "Company Registration Docs", "Bank Statement (3 months)", "Invitation Letter", "Business Plan (optional)"],
  FACTORY_VISIT:    ["Valid Passport", "Company Registration (optional)", "Business Intent Letter"],
  CANTON_FAIR:      ["Valid Passport", "Business Card / Company Letter", "Registration Form"],
  TRADE_EXHIBITION: ["Valid Passport", "Company Letter", "Event Registration"],
  CONFERENCE:       ["Valid Passport", "Company / Institution Letter", "Abstract (if presenting)"],
  EXCHANGE:         ["Valid ID", "Phone Number", "Amount to Exchange"],
  PRODUCT_SOURCING: ["Valid Passport", "Company Registration (optional)", "Product Specifications", "Business Intent Letter"],
}

const APPLY_STEPS: [string, string][] = [
  ["Send your certificate and results", "That is all you need to start."],
  ["Get your pre-admission", "We check your results, confirm the school and send you a pre-admission from EA Trade Link."],
  ["Complete your documents and pay the first registration fee", "You see the full document list for this programme. First payment: 4,000 RMB."],
  ["We apply to the school", "You wait for your JW form and admission papers."],
  ["Pay the remaining fees and get your visa", "Second registration payment 4,000 RMB, facilitation 200 USD and visa fee 200 USD."],
]

type Row = { label: string; sub?: string | null; value?: React.ReactNode }

const longDate = (d: Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })

export default async function OpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [opp, session] = await Promise.all([
    db.opportunity.findUnique({
      where: { id },
      include: { university: { select: { name: true, slug: true, city: true, country: true, logoUrl: true } } },
    }),
    auth(),
  ])
  if (!opp) notFound()

  const cfg = TYPE_CONFIG[opp.type] ?? TYPE_CONFIG.SCHOLARSHIP
  const isStudy = opp.type === "SCHOLARSHIP"
  const picture = isStudy ? null : opp.imageUrl
  // The programme's own document list when it has one, else the usual list for its type.
  let ownDocs: string[] = []
  try {
    const parsed = JSON.parse(opp.requiredDocuments || "[]")
    if (Array.isArray(parsed)) ownDocs = parsed.map((d) => (d && typeof d.label === "string" ? d.label : "")).filter(Boolean)
  } catch {
    ownDocs = []
  }
  const docs = ownDocs.length > 0 ? ownDocs : DOCS_REQUIRED[opp.type] ?? []

  // Role-based access check
  const accountType  = session?.user?.accountType ?? ""
  const userCanApply = !session?.user || canApplyForOpp(accountType, opp.type)
  const requiredRole = requiredRoleForOpp(opp.type)

  let userApplication = null
  if (session?.user?.id && userCanApply) {
    userApplication = await db.application.findFirst({
      where: { userId: session.user.id, opportunityId: id },
    })
  }

  // For scholarships: the rich scholarship record (same id) holds the structured financials
  let scholarshipFinancials: Record<string, unknown> | null = null
  let scholarshipData: Record<string, unknown> | null = null
  if (isStudy) {
    const sch = await db.scholarship.findUnique({ where: { id } })
    if (sch) {
      scholarshipData = { language: sch.language, duration: sch.duration, ageRange: sch.ageRange, intake: sch.intake }
      try { scholarshipFinancials = JSON.parse(sch.financialsJson || "{}") } catch { /* legacy */ }
    }
  }

  const tags: string[] = (() => { try { return JSON.parse(opp.tags || "[]") } catch { return [] } })()
  const parsedModel = parseFinancialModel(opp.financialModel)
  const financialModel = parsedModel && hasFinancialContent(parsedModel) ? parsedModel : null
  const deadline = opp.deadline ? new Date(opp.deadline) : null
  const daysLeft = deadline ? Math.ceil((deadline.getTime() - Date.now()) / 86400000) : null
  const isUrgent = daysLeft !== null && daysLeft <= 14 && daysLeft >= 0

  const school = opp.university?.name ?? opp.organization
  const place = opp.university ? `${opp.university.city}, ${opp.university.country}` : opp.location
  const back = isStudy
    ? { href: "/programs", label: "Programmes" }
    : opp.type === "JOB"
      ? { href: "/jobs", label: "Jobs" }
      : { href: "/business", label: "Business" }
  const kicker = [isStudy ? levelLabel(opp.degreeLevel) : cfg.label, ...tags.slice(0, 3)].filter(Boolean).join(" · ")

  const facts: Row[] = [
    deadline ? { label: "Apply by", value: longDate(deadline), sub: isUrgent ? `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left` : null } : null,
    opp.startDate ? { label: "Starts", value: new Date(opp.startDate).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) } : null,
    opp.slots ? { label: "Places", value: String(opp.slots) } : null,
  ].filter(Boolean) as Row[]

  const details: Row[] = (
    isStudy
      ? [
          opp.degreeLevel ? { label: "Level", value: levelLabel(opp.degreeLevel) } : null,
          opp.fieldOfStudy ? { label: "Field", value: opp.fieldOfStudy } : null,
          scholarshipData?.language ? { label: "Language", value: String(scholarshipData.language) } : null,
          scholarshipData?.duration ? { label: "Duration", value: String(scholarshipData.duration) } : null,
          scholarshipData?.ageRange ? { label: "Age", value: String(scholarshipData.ageRange) } : null,
          scholarshipData?.intake ? { label: "Intake", value: String(scholarshipData.intake) } : null,
        ]
      : opp.type === "JOB"
        ? [
            opp.salary ? { label: "Salary", value: opp.salary } : null,
            opp.jobType ? { label: "Job type", value: opp.jobType } : null,
            opp.contractDuration ? { label: "Contract", value: opp.contractDuration } : null,
          ]
        : opp.type === "FACTORY_VISIT"
          ? [
              opp.visitDuration ? { label: "Duration", value: opp.visitDuration } : null,
              opp.groupSizeMax ? { label: "Group size", value: `Up to ${opp.groupSizeMax} people` } : null,
            ]
          : [
              opp.eventDates ? { label: "Dates", value: opp.eventDates } : null,
              opp.venue ? { label: "Venue", value: opp.venue } : null,
              opp.registrationFee ? { label: "Registration", value: opp.registrationFee } : null,
            ]
  ).filter(Boolean) as Row[]

  const requirements = opp.requirements
    ? opp.requirements.split(opp.requirements.includes("\n") ? /\n+/ : ",").map((r) => r.trim()).filter(Boolean)
    : []
  const covered = [
    opp.tuitionCovered ? "Full tuition" : null,
    opp.livingAllowance ? "Living allowance" : null,
    opp.flightTicket ? "Flight ticket" : null,
  ].filter(Boolean) as string[]

  return (
    <PublicShell>
      <header className="site-wrap pt-8 sm:pt-12">
        <Link href={back.href} className="site-dim inline-flex min-h-9 items-center gap-1.5 text-[13.5px] transition-colors hover:text-[color:var(--ink)]">
          <ArrowLeft className="h-3.5 w-3.5" />
          {back.label}
        </Link>
        {kicker && <p className="site-gold mt-5 text-[13.5px] font-medium">{kicker}</p>}
        <h1 className="site-h1 mt-2 max-w-3xl">{opp.title}</h1>
        <div className="mt-4 flex items-center gap-3">
          {opp.university?.logoUrl && (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={opp.university.logoUrl} alt="" className="h-full w-full object-contain" />
            </span>
          )}
          <p className="min-w-0 text-[15px] leading-snug">
            {opp.university ? (
              <Link href={`/universities/${opp.university.slug}`} className="font-medium underline-offset-4 hover:underline">
                {school}
              </Link>
            ) : (
              <span className="font-medium">{school}</span>
            )}
            <span className="site-dim block">{place}</span>
          </p>
        </div>
      </header>

      <div className="site-wrap grid gap-x-16 gap-y-2 pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Applying: first thing on a phone, beside the page on a wide screen */}
        <aside className="lg:sticky lg:top-24 lg:order-2 lg:self-start">
          {facts.length > 0 && <Rows items={facts} first />}
          <div className={facts.length > 0 ? "pt-6" : ""}>
            {session && !userCanApply && requiredRole ? (
              <WrongRoleBlock currentRole={accountType as "STUDENT" | "BUSINESS"} requiredRole={requiredRole} variant="inline" />
            ) : userApplication ? (
              <>
                <p className="flex items-center gap-2 text-[15px] font-medium">
                  <Check className="site-gold h-4 w-4" />
                  You have applied
                </p>
                <p className="site-dim mt-1 text-[14px]">
                  Status: {userApplication.status.replace(/_/g, " ").toLowerCase()}
                </p>
                <Link href={`/dashboard/applications/${userApplication.id}`} className="site-btn mt-5">
                  Track your application
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={session ? `/apply/${opp.id}` : `/login?redirect=/apply/${opp.id}`}
                  className="site-btn min-w-[9.5rem]"
                >
                  Apply
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="site-dim mt-3 text-[13.5px] leading-relaxed">
                  {session
                    ? "No fees until your application is accepted."
                    : "You apply with a free account. No fees until your application is accepted."}
                </p>
              </>
            )}
          </div>
        </aside>

        <div className="min-w-0 lg:order-1">
          {/* A study programme shows no poster: every programme page reads the same, in rows
              (Nino, 2026-12-24). The uploaded poster stays stored; it is only not drawn here. */}
          {picture && (
            <div className="site-photo mb-8 mt-8 max-w-2xl lg:mt-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={picture} alt="" className="block h-auto w-full" />
            </div>
          )}

          <div className={`site-dim max-w-2xl space-y-4 whitespace-pre-line text-[15.5px] leading-relaxed ${picture ? "" : "mt-8 lg:mt-0"}`}>
            {opp.description.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para.trim()}</p>
            ))}
          </div>

          {financialModel && <FinancialModelSection model={financialModel} />}

          {isStudy && scholarshipFinancials && <ScholarshipFinancialSection fin={scholarshipFinancials} />}

          {/* Scholarships without the structured record: the written summary */}
          {isStudy && !scholarshipFinancials && (opp.benefits || (!financialModel && covered.length > 0)) && (
            <Section title={financialModel ? "Scholarship in short" : "What is covered"}>
              {opp.benefits && <p className="site-dim max-w-2xl whitespace-pre-line text-[15px] leading-relaxed">{opp.benefits}</p>}
              {!financialModel && covered.length > 0 && (
                <div className={opp.benefits ? "mt-4" : ""}>
                  <Rows items={covered.map((label) => ({ label, value: <Covered /> }))} />
                </div>
              )}
            </Section>
          )}

          {!isStudy && opp.benefits && (
            <Section title="What you get">
              <p className="site-dim max-w-2xl whitespace-pre-line text-[15px] leading-relaxed">{opp.benefits}</p>
            </Section>
          )}

          {details.length > 0 && (
            <Section title={isStudy ? "The programme" : opp.type === "JOB" ? "The job" : "Details"}>
              <Rows items={details} />
            </Section>
          )}

          {requirements.length > 0 && (
            <Section title="Requirements">
              <ul className="max-w-2xl">
                {requirements.map((r, i) => (
                  <li key={i} className="site-line flex gap-3 py-3 text-[15px] leading-relaxed">
                    <span className="site-gold shrink-0" aria-hidden>–</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Study programmes: how applying works with us. The full document
              list is given after the pre-admission, so it is not listed here. */}
          {isStudy && (
            <Section title="How to apply">
              <ol className="max-w-2xl">
                {APPLY_STEPS.map(([title, text], i) => (
                  <li key={title} className="site-line flex gap-4 py-3.5">
                    <span className="site-gold w-4 shrink-0 text-[15px] font-semibold tabular-nums">{i + 1}</span>
                    <div>
                      <p className="text-[15px] font-medium leading-snug">{title}</p>
                      <p className="site-dim mt-1 text-[14.5px] leading-relaxed">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="site-dim mt-4 text-[13.5px]">
                You pay in Tanzanian shillings by mobile money, at our rate of the day.
              </p>
            </Section>
          )}

          {!isStudy && docs.length > 0 && (
            <Section title="Documents you need">
              <ul className="grid max-w-2xl gap-x-10 sm:grid-cols-2">
                {docs.map((doc, i) => (
                  <li key={i} className="site-line py-3 text-[15px]">{doc}</li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </PublicShell>
  )
}

/** One part of the page: a thin line, a heading, then plain content. */
function Section({ title, note, children }: { title: string; note?: string | null; children: React.ReactNode }) {
  return (
    <section className="site-rule mt-10 pt-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="site-h2">
          {title}
          <span className="site-dot">.</span>
        </h2>
        {note && <p className="site-gold text-[14px] font-medium">{note}</p>}
      </div>
      {children}
    </section>
  )
}

/** Label on the left, value on the right, a thin line under each. */
function Rows({ items, first = false }: { items: Row[]; first?: boolean }) {
  return (
    <dl className={first ? "site-rule lg:border-t-0" : ""}>
      {items.map((it, i) => (
        <div key={i} className="site-line flex items-baseline justify-between gap-6 py-3 text-[15px]">
          <dt className="min-w-0">
            <span className="block">{it.label}</span>
            {it.sub && <span className="site-dim mt-0.5 block text-[13.5px] leading-snug">{it.sub}</span>}
          </dt>
          {it.value != null && <dd className="max-w-[60%] shrink-0 text-right font-medium">{it.value}</dd>}
        </div>
      ))}
    </dl>
  )
}

function Covered({ words = "Covered" }: { words?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Check className="site-gold h-3.5 w-3.5" />
      {words}
    </span>
  )
}

function Sub({ children }: { children: React.ReactNode }) {
  return <h3 className="site-dim mb-1 mt-7 text-[13.5px] font-medium">{children}</h3>
}

function Notes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null
  return (
    <ul className="site-dim mt-5 max-w-2xl space-y-1.5 text-[14px] leading-relaxed">
      {notes.map((n, i) => (
        <li key={i}>{n}</li>
      ))}
    </ul>
  )
}

const MODEL_SUMMARY: Record<FinancialModel["fundingType"], string> = {
  FULLY_COVERED: "All major costs are covered.",
  PARTIALLY_COVERED: "Part of the cost is covered. See what is included below.",
  SELF_FUNDED: "There is no financial support. You pay all costs.",
  CONDITIONAL: "The support depends on the result of your evaluation.",
  CUSTOM: "This one has its own arrangement. See the details below.",
}

// ── What the opportunity covers and what the applicant pays ──────────────────
function FinancialModelSection({ model }: { model: FinancialModel }) {
  const included = model.benefits.filter((b) => b.included)
  return (
    <Section title="Costs and cover" note={FM_META[model.fundingType]?.label}>
      <p className="site-dim max-w-2xl text-[15px] leading-relaxed">{MODEL_SUMMARY[model.fundingType]}</p>

      {included.length > 0 && (
        <>
          <Sub>Included</Sub>
          <Rows items={included.map((b) => ({ label: b.label, value: b.details || <Covered words="Included" /> }))} />
        </>
      )}

      {model.stipends.length > 0 && (
        <>
          <Sub>Allowances</Sub>
          <Rows items={model.stipends.map((s) => ({ label: s.label, sub: s.period, value: s.amount }))} />
        </>
      )}

      {model.costs.length > 0 && (
        <>
          <Sub>What you pay</Sub>
          <Rows
            items={model.costs.map((c) => ({
              label: c.label,
              sub: `${c.mandatory ? "Required" : "Optional"}${c.refundable ? " · Refundable" : ""}`,
              value: c.amount ? `${c.amount} ${c.currency}` : null,
            }))}
          />
        </>
      )}

      {model.notes && <Notes notes={[model.notes]} />}
    </Section>
  )
}

// ── The scholarship record's own breakdown ───────────────────────────────────
function ScholarshipFinancialSection({ fin }: { fin: Record<string, unknown> }) {
  const isRich = fin.tuition !== null && typeof fin.tuition === "object"
  const schType = fin.scholarshipType as ScholarshipFundingType | undefined
  const notes = (fin.notes as string[] | undefined) ?? []

  // Older records: plain words per line
  if (!isRich) {
    const legacy: Row[] = [
      { label: "Tuition", value: fin.tuition as string },
      { label: "Accommodation", value: fin.accommodation as string },
      { label: "Stipend", value: fin.stipend as string },
      { label: "Registration fee", value: fin.registrationFee as string },
      { label: "Deposit", value: fin.deposit as string },
    ].filter((r) => r.value)
    if (!legacy.length && !notes.length) return null
    return (
      <Section title="Fees and cover">
        {legacy.length > 0 && <Rows items={legacy} />}
        <Notes notes={notes} />
      </Section>
    )
  }

  const tuition  = fin.tuition as Record<string, unknown> | null
  const accom    = fin.accommodation as Record<string, unknown> | null
  const stipend  = fin.stipend as Record<string, unknown> | null
  const add      = fin.additionalSupport as Record<string, unknown> | null
  const payments = fin.payments as Record<string, unknown> | null

  type Status = "covered" | "partial" | "not" | "info"
  const rows: { label: string; status: Status; detail?: string }[] = []

  if (tuition) {
    const pct = tuition.percentageCovered as number | undefined
    const covered = tuition.covered as boolean
    rows.push({
      label: "Tuition fees",
      status: covered ? (pct && pct < 100 ? "partial" : "covered") : "not",
      detail: covered
        ? (tuition.discountedCost ? `${tuition.discountedCost} covered` : pct ? `${pct}% covered` : tuition.fullCost ? `Was ${tuition.fullCost}` : "Fully covered")
        : tuition.fullCost ? `${tuition.fullCost}/year (student pays)` : undefined,
    })
  }
  if (accom && accom.enabled) {
    const cov = accom.coverage as string
    rows.push({
      label: "Accommodation",
      status: cov === "FULL" ? "covered" : cov === "PARTIAL" ? "partial" : "not",
      detail: accom.amount ? String(accom.amount) : undefined,
    })
  }
  if (stipend && stipend.enabled) {
    rows.push({ label: "Monthly stipend", status: "covered", detail: stipend.monthlyAmount ? String(stipend.monthlyAmount) : undefined })
  } else if (stipend && !stipend.enabled) {
    rows.push({ label: "Monthly stipend", status: "not" })
  }
  if (add) {
    if (add.flightTicket) rows.push({ label: "Flight ticket", status: "covered" })
    if (add.insurance) rows.push({ label: "Health insurance", status: "covered" })
    if (add.otherBenefits) rows.push({ label: "Extra benefits", status: "info", detail: String(add.otherBenefits) })
  }

  const fees = (
    payments?.enabled
      ? ([
          ["Registration fee", payments.registrationFee],
          ["Application fee", payments.applicationFee],
          ["Seat deposit", payments.seatDeposit],
          ["Processing fee", payments.processingFee],
        ] as [string, unknown][]).filter(([, v]) => v)
      : []
  ).map(([label, v]) => ({ label, value: String(v) }))

  if (!rows.length && !fees.length && !notes.length) return null

  return (
    <Section title="What is covered" note={schType ? FUNDING_TYPE_META[schType]?.label : null}>
      {rows.length > 0 && (
        <Rows
          items={rows.map((r) => ({
            label: r.label,
            sub: r.detail,
            value:
              r.status === "covered" ? <Covered /> :
              r.status === "partial" ? "Partly covered" :
              r.status === "not" ? <span className="site-dim font-normal">Not covered</span> : null,
          }))}
        />
      )}
      {fees.length > 0 && (
        <>
          <Sub>Fees to pay</Sub>
          <Rows items={fees} />
        </>
      )}
      <Notes notes={notes} />
    </Section>
  )
}
