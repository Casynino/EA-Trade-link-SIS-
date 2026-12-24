import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"
import { UniversityCard } from "@/components/public/university-card"
import { UniversitySearch } from "@/components/public/university-search"
import { db } from "@/lib/db"
import { STUDY_TYPE } from "@/lib/program-query"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Partner Universities",
  description:
    "Every university EA Trade Link places students in, in China and Malaysia. See the city, the ranking and all the programmes each school offers.",
}

export default async function UniversitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; country?: string }>
}) {
  const sp = await searchParams
  const universities = await db.university.findMany({
    where: { isActive: true },
    orderBy: [{ isFeatured: "desc" }, { ranking: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { opportunities: { where: { isActive: true, type: STUDY_TYPE } } } },
    },
  })

  const countries = Array.from(new Set(universities.map((u) => u.country))).sort()
  const country = sp.country ?? ""
  const cities = Array.from(
    new Set(universities.filter((u) => !country || u.country === country).map((u) => u.city))
  ).sort()

  const q = sp.q?.trim().toLowerCase() ?? ""
  const city = sp.city ?? ""
  const filtered = universities.filter((u) => {
    if (country && u.country !== country) return false
    if (city && u.city !== city) return false
    if (!q) return true
    return (
      u.name.toLowerCase().includes(q) ||
      (u.chineseName ?? "").toLowerCase().includes(q) ||
      u.city.toLowerCase().includes(q) ||
      u.country.toLowerCase().includes(q)
    )
  })

  return (
    <PublicShell>
      <PublicPageHeader
        title="Universities"
        description="The schools we place students in. Open one to see every programme it offers."
      />

      {countries.length > 1 && (
        <div className="site-wrap">
          <nav className="site-tabs" aria-label="Country">
            <Link href="/universities" className="site-tab" aria-current={!country ? "page" : undefined}>
              All
            </Link>
            {countries.map((c) => (
              <Link
                key={c}
                href={`/universities?country=${encodeURIComponent(c)}`}
                className="site-tab"
                aria-current={country === c ? "page" : undefined}
              >
                {c}
              </Link>
            ))}
          </nav>
        </div>
      )}

      <section className="site-wrap pt-6">
        {universities.length > 0 && <UniversitySearch cities={cities} />}

        {filtered.length > 0 ? (
          <>
            <p className="site-faint mb-5 mt-6 text-[13.5px]">
              {filtered.length}
              {filtered.length !== universities.length ? ` of ${universities.length}` : ""}{" "}
              {universities.length === 1 ? "university" : "universities"}
            </p>
            <div className="site-grid">
              {filtered.map((u) => (
                <UniversityCard key={u.id} uni={u} programCount={u._count.opportunities} />
              ))}
            </div>
          </>
        ) : (
          <div className="mt-6">
            <PublicEmpty
              title={universities.length === 0 ? "Schools are being added" : "No university matches"}
              text={
                universities.length === 0
                  ? "You can still browse the programmes, or tell us what you want to study and we match you to a school."
                  : "Try another name or city."
              }
            >
              {universities.length === 0 ? (
                <>
                  <Link href="/programs" className="site-btn-line">
                    See programmes
                  </Link>
                  <Link href="/apply-to-china" className="site-btn">
                    Start an application
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </>
              ) : (
                <Link href="/universities" className="site-btn-line">
                  Clear search
                </Link>
              )}
            </PublicEmpty>
          </div>
        )}
      </section>
    </PublicShell>
  )
}
