import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"
import { ProgramRow, ProgramList } from "@/components/public/program-row"
import { Pager } from "@/components/public/pager"
import { ProgramFilterBar } from "@/components/public/program-filter-bar"
import { fetchPrograms } from "@/lib/program-query"
import { STUDY_LEVELS } from "@/lib/study-levels"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Scholarships to Study Abroad",
  description:
    "Full and partial scholarships at partner universities. See what each one covers and apply through EA Trade Link.",
}

export default async function ScholarshipsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; field?: string; city?: string; funding?: string; level?: string; page?: string }>
}) {
  const sp = await searchParams
  const { programs, cities, fields, total, totalForLevel, page, pages } = await fetchPrograms({
    scholarshipOnly: true,
    level: sp.level,
    q: sp.q,
    field: sp.field,
    city: sp.city,
    funding: sp.funding,
    page: Number(sp.page) || 1,
  })

  return (
    <PublicShell>
      <PublicPageHeader
        title="Scholarships"
        description="Every funded place we have open. Each one says what it covers before you apply."
      />

      <div className="site-wrap">
        <nav className="site-tabs" aria-label="Level">
          <Link href="/scholarships" className="site-tab" aria-current={!sp.level ? "page" : undefined}>
            All
          </Link>
          {STUDY_LEVELS.map((l) => (
            <Link
              key={l.slug}
              href={`/scholarships?level=${l.value}`}
              className="site-tab"
              aria-current={sp.level === l.value ? "page" : undefined}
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
            <p className="site-faint mb-2 mt-6 text-[13.5px]">
              {total.toLocaleString("en-GB")} {total === 1 ? "scholarship" : "scholarships"}
            </p>
            <ProgramList>
              {programs.map((p) => (
                <ProgramRow key={p.id} opp={p} />
              ))}
            </ProgramList>
            <div className="site-rule" />
            <Pager path="/scholarships" params={sp} page={page} pages={pages} />
          </>
        ) : (
          <div className="mt-6">
            <PublicEmpty
              title="No scholarship listed here right now"
              text="New places come in through the year. Tell us what you want to study and we match you to one."
            >
              <Link href="/programs" className="site-btn-line">
                See all programmes
              </Link>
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
