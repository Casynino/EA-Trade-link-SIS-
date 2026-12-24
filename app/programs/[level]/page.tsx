import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"
import { ProgramCard } from "@/components/public/program-card"
import { ProgramFilterBar } from "@/components/public/program-filter-bar"
import { fetchPrograms } from "@/lib/program-query"
import { LEVEL_BY_SLUG, STUDY_LEVELS } from "@/lib/study-levels"

export const dynamic = "force-dynamic"

type Params = Promise<{ level: string }>
type Search = Promise<{ q?: string; field?: string; city?: string; funding?: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { level: slug } = await params
  const level = LEVEL_BY_SLUG[slug]
  if (!level) return { title: "Programmes" }
  return {
    title: `${level.label} Programmes`,
    description: `${level.blurb} Browse ${level.label.toLowerCase()} programmes at partner universities in China and Malaysia and apply through EA Trade Link.`,
  }
}

export default async function LevelProgramsPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const [{ level: slug }, sp] = await Promise.all([params, searchParams])
  const level = LEVEL_BY_SLUG[slug]
  if (!level) notFound()

  const { programs, cities, fields, totalForLevel } = await fetchPrograms({
    level: level.value,
    q: sp.q,
    field: sp.field,
    city: sp.city,
    funding: sp.funding,
  })

  return (
    <PublicShell>
      <PublicPageHeader title={level.label} description={level.blurb} />

      <div className="site-wrap">
        <nav className="site-tabs" aria-label="Level">
          {STUDY_LEVELS.map((l) => (
            <Link
              key={l.slug}
              href={`/programs/${l.slug}`}
              className="site-tab"
              aria-current={l.slug === level.slug ? "page" : undefined}
            >
              {l.short}
            </Link>
          ))}
        </nav>
      </div>

      <section className="site-wrap pt-6">
        {totalForLevel > 0 && <ProgramFilterBar cities={cities} fields={fields} />}

        {programs.length > 0 ? (
          <>
            <p className="site-faint mb-5 mt-6 text-[13.5px]">
              {programs.length}
              {programs.length !== totalForLevel ? ` of ${totalForLevel}` : ""}{" "}
              {totalForLevel === 1 ? "programme" : "programmes"}
            </p>
            <div className="site-grid">
              {programs.map((p) => (
                <ProgramCard key={p.id} opp={p} />
              ))}
            </div>
          </>
        ) : (
          <div className="mt-6">
            <PublicEmpty
              title={totalForLevel === 0 ? "Nothing published at this level yet" : "No programme matches"}
              text={
                totalForLevel === 0
                  ? "Tell us what you want to study and we match you to a school and a scholarship."
                  : "Try fewer filters, or tell us what you want and we match you."
              }
            >
              {totalForLevel > 0 && (
                <Link href={`/programs/${level.slug}`} className="site-btn-line">
                  Clear filters
                </Link>
              )}
              <Link href="/apply-to-china" className="site-btn">
                Start an application
                <ArrowRight className="h-4 w-4" />
              </Link>
            </PublicEmpty>
          </div>
        )}
      </section>
    </PublicShell>
  )
}
