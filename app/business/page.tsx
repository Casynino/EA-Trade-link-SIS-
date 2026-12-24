import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { OppCard } from "@/components/opportunities/opp-card"
import { BUSINESS_SERVICES } from "@/lib/business-services"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "China Business Services | EA Trade Link",
  description:
    "Business visa, Canton Fair registration, verified factory visits and product sourcing for East African businesses trading with China.",
}

const ALL_BUSINESS_TYPES = BUSINESS_SERVICES.flatMap((s) => [...s.types])

export default async function BusinessPage() {
  const opportunities = await db.opportunity.findMany({
    where: { isActive: true, type: { in: ALL_BUSINESS_TYPES } },
    orderBy: [{ isFeatured: "desc" }, { startDate: "asc" }, { createdAt: "desc" }],
    take: 9,
  })

  const counts = await db.opportunity.groupBy({
    by: ["type"],
    where: { isActive: true, type: { in: ALL_BUSINESS_TYPES } },
    _count: true,
  })
  const byType = Object.fromEntries(counts.map((c) => [c.type, c._count])) as Record<string, number>

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="For businesses"
        title="Doing business with China"
        description="Visas, trade fairs, factory visits and sourcing — the four things East African importers actually need, each handled end to end."
      />

      {/* Services */}
      <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {BUSINESS_SERVICES.map((s) => {
            const Icon = s.icon
            const count = s.types.reduce((n, t) => n + (byType[t] ?? 0), 0)
            return (
              <Link
                key={s.slug}
                href={`/business/${s.slug}`}
                className="group flex flex-col rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="flex items-center gap-2.5 text-[16px] font-bold text-white">
                    <Icon className="h-4.5 w-4.5 shrink-0" style={{ color: "#D4AF37" }} />
                    {s.label}
                  </h2>
                  {count > 0 && (
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{ background: "rgba(212,175,55,0.14)", color: "#D4AF37" }}
                    >
                      {count} open
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "rgba(255,255,255,0.5)" }}>
                  {s.blurb}
                </p>
                <ul className="mt-4 space-y-1.5">
                  {s.points.map((p) => (
                    <li
                      key={p}
                      className="flex gap-2 text-[12.5px] leading-relaxed"
                      style={{ color: "rgba(255,255,255,0.42)" }}
                    >
                      <span style={{ color: "#D4AF37" }}>·</span>
                      {p}
                    </li>
                  ))}
                </ul>
                <span
                  className="mt-5 inline-flex items-center gap-1 text-[13px] font-semibold transition-all group-hover:gap-1.5"
                  style={{ color: "#D4AF37" }}
                >
                  See {s.label.toLowerCase()}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* What is open */}
      {opportunities.length > 0 && (
        <section
          style={{ background: "rgba(8,15,42,0.6)", borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6">
            <h2 className="text-2xl font-black text-white">Open right now</h2>
            <p className="mb-6 mt-1.5 text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
              Upcoming trips, fairs and services you can register for today.
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {opportunities.map((o) => (
                <OppCard key={o.id} opp={o} />
              ))}
            </div>
          </div>
        </section>
      )}
    </PublicShell>
  )
}
