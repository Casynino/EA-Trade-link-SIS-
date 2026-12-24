import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"
import { ProgramRow, ProgramList } from "@/components/public/program-row"
import { Pager } from "@/components/public/pager"
import { db } from "@/lib/db"
import { ProgramFilterBar } from "@/components/public/program-filter-bar"
import { fetchPrograms } from "@/lib/program-query"
import { LEVEL_BY_SLUG, STUDY_LEVELS } from "@/lib/study-levels"

export const dynamic = "force-dynamic"

type Params = Promise<{ level: string }>
type Search = Promise<{ q?: string; field?: string; city?: string; funding?: string; university?: string; page?: string }>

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

  const [{ programs, cities, fields, total, totalForLevel, page, pages }, school] = await Promise.all([
    fetchPrograms({
      level: level.value,
      q: sp.q,
      field: sp.field,
      city: sp.city,
      funding: sp.funding,
      university: sp.university,
      page: Number(sp.page) || 1,
    }),
    sp.university
      ? db.university.findFirst({ where: { slug: sp.university, isActive: true }, select: { name: true, slug: true } })
      : null,
  ])
  const keep = sp.university ? `?university=${encodeURIComponent(sp.university)}` : ""

  return (
    <PublicShell>
      <PublicPageHeader title={level.label} description={level.blurb} />

      <div className="site-wrap">
        <nav className="site-tabs" aria-label="Level">
          {STUDY_LEVELS.map((l) => (
            <Link
              key={l.slug}
              href={`/programs/${l.slug}${keep}`}
              className="site-tab"
              aria-current={l.slug === level.slug ? "page" : undefined}
            >
              {l.short}
            </Link>
          ))}
        </nav>
      </div>

      <section className="site-wrap pt-6">
        {school && (
          <p className="mb-4 text-[14.5px]">
            <span className="site-dim">At </span>
            <Link href={`/universities/${school.slug}`} className="font-semibold underline-offset-4 hover:underline">
              {school.name}
            </Link>
            <span className="site-faint"> · </span>
            <Link href={`/programs/${level.slug}`} className="site-gold font-medium underline underline-offset-4">
              All schools
            </Link>
          </p>
        )}
        {totalForLevel > 0 && <ProgramFilterBar cities={school ? [] : cities} fields={fields} />}

        {programs.length > 0 ? (
          <>
            <p className="site-faint mb-2 mt-6 text-[13.5px]">
              {total.toLocaleString("en-GB")}
              {total !== totalForLevel ? ` of ${totalForLevel.toLocaleString("en-GB")}` : ""}{" "}
              {totalForLevel === 1 ? "programme" : "programmes"}
            </p>
            <ProgramList>
              {programs.map((p) => (
                <ProgramRow key={p.id} opp={p} showLevel={false} />
              ))}
            </ProgramList>
            <div className="site-rule" />
            <Pager path={`/programs/${level.slug}`} params={sp} page={page} pages={pages} />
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
