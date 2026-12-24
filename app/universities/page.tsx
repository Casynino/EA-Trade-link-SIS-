import type { Metadata } from "next"
import Link from "next/link"
import { Building2, ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { UniversityCard } from "@/components/public/university-card"
import { UniversitySearch } from "@/components/public/university-search"
import { db } from "@/lib/db"
import { STUDY_TYPE } from "@/lib/program-query"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Partner Universities | EA Trade Link",
  description:
    "Every university EA Trade Link places students in, in China and Malaysia — see the city, the ranking and all the programmes each school offers.",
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
      _count: {
        select: { opportunities: { where: { isActive: true, type: STUDY_TYPE } } },
      },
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
        eyebrow="Study abroad"
        title="Partner universities"
        description="These are the schools we place students in. Open any one to read about it and see every programme it offers."
      />

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-6">
        {countries.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {["", ...countries].map((c) => (
              <Link
                key={c || "all"}
                href={c ? `/universities?country=${encodeURIComponent(c)}` : "/universities"}
                className="rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
                style={
                  country === c
                    ? { background: "#D4AF37", color: "#05091a" }
                    : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)" }
                }
              >
                {c || "All countries"}
              </Link>
            ))}
          </div>
        )}

        {universities.length > 0 && <UniversitySearch cities={cities} />}

        <p className="mb-5 mt-5 text-[13px]" style={{ color: "rgba(255,255,255,0.45)" }}>
          Showing <span className="font-semibold text-white/75">{filtered.length}</span>
          {filtered.length !== universities.length ? ` of ${universities.length}` : ""}{" "}
          {universities.length === 1 ? "university" : "universities"}
        </p>

        {filtered.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((u) => (
              <UniversityCard key={u.id} uni={u} programCount={u._count.opportunities} />
            ))}
          </div>
        ) : (
          <div
            className="rounded-2xl p-10 text-center"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}
          >
            <Building2 className="mx-auto h-8 w-8" style={{ color: "rgba(255,255,255,0.3)" }} />
            <h2 className="mt-4 text-lg font-bold text-white">
              {universities.length === 0 ? "No universities listed yet" : "No university matches that search"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
              {universities.length === 0
                ? "Start an application and we will match you to a suitable university."
                : "Try a different name or city."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {universities.length > 0 && (
                <Link
                  href="/universities"
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white/70 transition-colors hover:text-white"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" }}
                >
                  Clear search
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
