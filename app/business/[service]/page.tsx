import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, CheckCircle2, CalendarX } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { OppCard } from "@/components/opportunities/opp-card"
import { SERVICE_BY_SLUG, BUSINESS_SERVICES } from "@/lib/business-services"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ service: string }> }): Promise<Metadata> {
  const { service: slug } = await params
  const s = SERVICE_BY_SLUG[slug]
  if (!s) return { title: "Business Services | EA Trade Link" }
  return {
    title: `${s.title} | EA Trade Link`,
    description: s.blurb,
  }
}

export default async function BusinessServicePage({ params }: { params: Promise<{ service: string }> }) {
  const { service: slug } = await params
  const service = SERVICE_BY_SLUG[slug]
  if (!service) notFound()

  const opportunities = await db.opportunity.findMany({
    where: { isActive: true, type: { in: [...service.types] } },
    orderBy: [{ isFeatured: "desc" }, { startDate: "asc" }, { createdAt: "desc" }],
  })

  return (
    <PublicShell>
      <PublicPageHeader eyebrow="Business services" title={service.title} description={service.blurb}>
        <div className="mt-6 flex flex-wrap gap-2">
          {BUSINESS_SERVICES.map((s) => (
            <Link
              key={s.slug}
              href={`/business/${s.slug}`}
              className="rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
              style={
                s.slug === service.slug
                  ? { background: "#D4AF37", color: "#05091a" }
                  : {
                      background: "rgba(255,255,255,0.06)",
                      color: "rgba(255,255,255,0.6)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }
              }
            >
              {s.label}
            </Link>
          ))}
        </div>
      </PublicPageHeader>

      {/* What you get */}
      <section className="mx-auto max-w-7xl px-5 pb-12 sm:px-6">
        <div
          className="rounded-2xl p-5 sm:p-6"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}
        >
          <h2 className="text-[15px] font-bold text-white">What we handle</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {service.points.map((p) => (
              <li key={p} className="flex gap-2.5 text-[13.5px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#D4AF37" }} />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Listings */}
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-6">
        <h2 className="mb-1.5 text-2xl font-black text-white">
          {opportunities.length > 0 ? "Open for registration" : "Nothing scheduled right now"}
        </h2>
        <p className="mb-6 text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
          {opportunities.length > 0
            ? `${opportunities.length} ${opportunities.length === 1 ? "listing" : "listings"} you can book today.`
            : "Send us a request and we will arrange it for your dates."}
        </p>

        {opportunities.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {opportunities.map((o) => (
              <OppCard key={o.id} opp={o} />
            ))}
          </div>
        ) : (
          <div
            className="rounded-2xl p-10 text-center"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}
          >
            <CalendarX className="mx-auto h-8 w-8" style={{ color: "rgba(255,255,255,0.3)" }} />
            <p className="mx-auto mt-4 max-w-md text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
              We arrange {service.label.toLowerCase()} on request all year round. Tell us
              your dates and what you need and we will come back with a plan and a price.
            </p>
            <Link
              href={service.slug === "visa" ? "/apply-visa" : "/register"}
              className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.02]"
              style={{ background: "#D4AF37", color: "#05091a" }}
            >
              {service.slug === "visa" ? "Start a visa application" : "Send a request"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>
    </PublicShell>
  )
}
