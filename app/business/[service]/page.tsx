import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"
import { ListingCard } from "@/components/public/listing-card"
import { SERVICE_BY_SLUG, BUSINESS_SERVICES } from "@/lib/business-services"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ service: string }> }): Promise<Metadata> {
  const { service: slug } = await params
  const s = SERVICE_BY_SLUG[slug]
  if (!s) return { title: "Business Services" }
  return { title: s.label, description: s.blurb }
}

export default async function BusinessServicePage({ params }: { params: Promise<{ service: string }> }) {
  const { service: slug } = await params
  const service = SERVICE_BY_SLUG[slug]
  if (!service) notFound()

  const opportunities = await db.opportunity.findMany({
    where: { isActive: true, type: { in: [...service.types] } },
    orderBy: [{ isFeatured: "desc" }, { startDate: "asc" }, { createdAt: "desc" }],
  })

  // Where "ask us" leads: the visa form for visas, an account for the rest.
  const askHref = service.slug === "visa" ? "/apply-visa" : "/auth/business/register"
  const askWords = service.slug === "visa" ? "Start a visa application" : "Create a business account"

  return (
    <PublicShell>
      <PublicPageHeader title={service.label} description={service.blurb} />

      <div className="site-wrap">
        <nav className="site-tabs" aria-label="Service">
          {BUSINESS_SERVICES.map((s) => (
            <Link
              key={s.slug}
              href={`/business/${s.slug}`}
              className="site-tab"
              aria-current={s.slug === service.slug ? "page" : undefined}
            >
              {s.label}
            </Link>
          ))}
        </nav>
      </div>

      <section className="site-wrap pt-8">
        <ol className="max-w-2xl">
          {service.points.map((p, i) => (
            <li key={p} className="site-rule flex gap-4 py-3.5 text-[15px] leading-relaxed first:border-t-0">
              <span className="site-gold w-5 shrink-0 font-semibold tabular-nums">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="site-wrap pt-12">
        {opportunities.length > 0 ? (
          <>
            <h2 className="site-h2 mb-6">
              Open now<span className="site-dot">.</span>
            </h2>
            <div className="site-grid">
              {opportunities.map((o) => (
                <ListingCard key={o.id} opp={o} />
              ))}
            </div>
          </>
        ) : (
          <PublicEmpty
            title="Arranged on request"
            text="Nothing is scheduled right now. Tell us your dates and what you need and we plan it for you."
          >
            <Link href={askHref} className="site-btn">
              {askWords}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </PublicEmpty>
        )}
      </section>
    </PublicShell>
  )
}
