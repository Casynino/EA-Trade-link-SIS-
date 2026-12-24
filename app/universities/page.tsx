import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"
import { UniversityRow } from "@/components/public/university-card"
import { UniversitySearch } from "@/components/public/university-search"
import { db } from "@/lib/db"
import { STUDY_TYPE } from "@/lib/program-query"
import { Pager } from "@/components/public/pager"
import type { Prisma } from "@prisma/client"

const PAGE_SIZE = 40

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Partner Universities",
  description:
    "Every university EA Trade Link places students in, in China and Malaysia. See the city, the ranking and all the programmes each school offers.",
}

export default async function UniversitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; country?: string; page?: string }>
}) {
  const sp = await searchParams
  const country = sp.country ?? ""
  const city = sp.city ?? ""
  const q = sp.q?.trim() ?? ""
  const page = Math.max(1, Number(sp.page) || 1)

  const inCountry: Prisma.UniversityWhereInput = { isActive: true, ...(country ? { country } : {}) }
  const where: Prisma.UniversityWhereInput = {
    ...inCountry,
    ...(city ? { city } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { chineseName: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
            { province: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  }

  const [universities, total, totalAll, countryRows, cityRows] = await Promise.all([
    db.university.findMany({
      where,
      // Schools with the most to apply for come first.
      orderBy: [{ isFeatured: "desc" }, { opportunities: { _count: "desc" } }, { name: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        _count: { select: { opportunities: { where: { isActive: true, type: STUDY_TYPE } } } },
      },
    }),
    db.university.count({ where }),
    db.university.count({ where: { isActive: true } }),
    db.university.groupBy({ by: ["country"], where: { isActive: true } }),
    db.university.groupBy({ by: ["city"], where: inCountry }),
  ])
  const countries = countryRows.map((c) => c.country).sort()
  const cities = cityRows.map((c) => c.city).sort()
  const filtered = universities
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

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
        {totalAll > 0 && <UniversitySearch cities={cities} />}

        {filtered.length > 0 ? (
          <>
            <p className="site-faint mb-2 mt-6 text-[13.5px]">
              {total.toLocaleString("en-GB")}
              {total !== totalAll ? ` of ${totalAll.toLocaleString("en-GB")}` : ""}{" "}
              {totalAll === 1 ? "university" : "universities"}
            </p>
            <ul className="grid gap-x-12 lg:grid-cols-2">
              {filtered.map((u) => (
                <UniversityRow key={u.id} uni={u} programCount={u._count.opportunities} />
              ))}
            </ul>
            <div className="site-rule" />
            <Pager path="/universities" params={sp} page={page} pages={pages} />
          </>
        ) : (
          <div className="mt-6">
            <PublicEmpty
              title={totalAll === 0 ? "Schools are being added" : "No university matches"}
              text={
                totalAll === 0
                  ? "You can still browse the programmes, or tell us what you want to study and we match you to a school."
                  : "Try another name or city."
              }
            >
              {totalAll === 0 ? (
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
