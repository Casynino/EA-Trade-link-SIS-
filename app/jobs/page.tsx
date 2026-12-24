import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"
import { ListingCard } from "@/components/public/listing-card"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Jobs in China",
  description: "Jobs and internships in China open to East Africans, with application support from EA Trade Link.",
}

export default async function JobsPage() {
  const jobs = await db.opportunity.findMany({
    where: { isActive: true, type: "JOB" },
    orderBy: [{ isFeatured: "desc" }, { deadline: "asc" }, { createdAt: "desc" }],
  })

  return (
    <PublicShell>
      <PublicPageHeader title="Jobs in China" description="Jobs and internships open for application right now." />

      <section className="site-wrap">
        {jobs.length > 0 ? (
          <>
            <p className="site-faint mb-5 text-[13.5px]">
              {jobs.length} {jobs.length === 1 ? "job" : "jobs"}
            </p>
            <div className="site-grid">
              {jobs.map((j) => (
                <ListingCard key={j.id} opp={j} />
              ))}
            </div>
          </>
        ) : (
          <PublicEmpty
            title="No job is open right now"
            text="New jobs are posted through the year. Check back soon."
          >
            <Link href="/register" className="site-btn">
              Create an account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </PublicEmpty>
        )}
      </section>
    </PublicShell>
  )
}
