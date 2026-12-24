import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, SearchX } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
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
  if (!level) return { title: "Programmes | EA Trade Link" }
  return {
    title: `${level.label} Programmes | EA Trade Link`,
    description: `${level.blurb} Browse ${level.label.toLowerCase()} programmes at partner universities in China and Malaysia and apply through EA Trade Link.`,
  }
}

export default async function LevelProgramsPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: Search
}) {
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

  const filtered = programs.length !== totalForLevel

  return (
    <PublicShell>
      <PublicPageHeader eyebrow={`${level.duration} · Study abroad`} title={`${level.label} programmes`} description={level.blurb}>
        {/* Level switcher */}
        <div className="mt-6 flex flex-wrap gap-2">
          {STUDY_LEVELS.map((l) => (
            <Link
              key={l.slug}
              href={`/programs/${l.slug}`}
              className="rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
              style={
                l.slug === level.slug
                  ? { background: "#D4AF37", color: "#05091a" }
                  : {
                      background: "rgba(255,255,255,0.06)",
                      color: "rgba(255,255,255,0.6)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }
              }
            >
              {l.label}
            </Link>
          ))}
        </div>
      </PublicPageHeader>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-6">
        <ProgramFilterBar cities={cities} fields={fields} />

        <p className="mb-5 mt-5 text-[13px]" style={{ color: "rgba(255,255,255,0.45)" }}>
          Showing <span className="font-semibold text-white/75">{programs.length}</span>
          {filtered ? ` of ${totalForLevel}` : ""}{" "}
          {totalForLevel === 1 ? "programme" : "programmes"}
        </p>

        {programs.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {programs.map((p) => (
              <ProgramCard key={p.id} opp={p} />
            ))}
          </div>
        ) : (
          <div
            className="rounded-2xl p-10 text-center"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}
          >
            <SearchX className="mx-auto h-8 w-8" style={{ color: "rgba(255,255,255,0.3)" }} />
            <h2 className="mt-4 text-lg font-bold text-white">
              {totalForLevel === 0
                ? `No ${level.label.toLowerCase()} programmes published yet`
                : "Nothing matches those filters"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
              {totalForLevel === 0
                ? "Start an application anyway — tell us what you want to study and we will match you to a suitable university and scholarship."
                : "Try clearing a filter, or start an application and we will match you to a suitable programme."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {totalForLevel > 0 && (
                <Link
                  href={`/programs/${level.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white/70 transition-colors hover:text-white"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" }}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Clear filters
                </Link>
              )}
              <Link
                href="/apply-to-china"
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.02]"
                style={{ background: "#D4AF37", color: "#05091a" }}
              >
                Start an application
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </PublicShell>
  )
}
