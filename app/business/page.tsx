import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { ListingCard } from "@/components/public/listing-card"
import { BUSINESS_SERVICES } from "@/lib/business-services"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "China Business Services",
  description:
    "Business visa, Canton Fair registration, factory visits and product sourcing for East African businesses trading with China.",
}

const ALL_BUSINESS_TYPES = BUSINESS_SERVICES.flatMap((s) => [...s.types])

export default async function BusinessPage() {
  const [opportunities, counts] = await Promise.all([
    db.opportunity.findMany({
      where: { isActive: true, type: { in: ALL_BUSINESS_TYPES } },
      orderBy: [{ isFeatured: "desc" }, { startDate: "asc" }, { createdAt: "desc" }],
      take: 6,
    }),
    db.opportunity.groupBy({
      by: ["type"],
      where: { isActive: true, type: { in: ALL_BUSINESS_TYPES } },
      _count: true,
    }),
  ])
  const byType = Object.fromEntries(counts.map((c) => [c.type, c._count])) as Record<string, number>

  return (
    <PublicShell>
      <PublicPageHeader
        title="Business with China"
        description="Visa, trade fairs, factory visits and sourcing, arranged for you from Tanzania."
      />

      <section className="site-wrap">
        <ol>
          {BUSINESS_SERVICES.map((s, i) => {
            const open = s.types.reduce((n, t) => n + (byType[t] ?? 0), 0)
            return (
              <li key={s.slug} className="site-rule">
                <Link href={`/business/${s.slug}`} className="group flex min-h-[84px] items-center gap-4 py-4 sm:gap-6">
                  <span className="site-faint w-7 shrink-0 text-[13px] tabular-nums">0{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[19px] font-semibold transition-colors group-hover:text-[color:var(--gold)]">
                      {s.label}
                    </span>
                    <span className="site-dim mt-0.5 block text-[14px] leading-relaxed">{s.blurb}</span>
                  </span>
                  <span className="site-dim flex shrink-0 items-center gap-2.5 text-[13.5px]">
                    <span className="hidden sm:inline">{open > 0 ? `${open} open` : "On request"}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
        <div className="site-rule" />
      </section>

      {opportunities.length > 0 && (
        <section className="site-wrap pt-14">
          <h2 className="site-h2 mb-6">
            Open now<span className="site-dot">.</span>
          </h2>
          <div className="site-grid">
            {opportunities.map((o) => (
              <ListingCard key={o.id} opp={o} />
            ))}
          </div>
        </section>
      )}
    </PublicShell>
  )
}
