import type { Metadata } from "next"
import Link from "next/link"
import { GraduationCap, ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { LevelTiles } from "@/components/public/level-tiles"
import { ProgramCard } from "@/components/public/program-card"
import { fetchPrograms, countByLevel } from "@/lib/program-query"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Study Programmes Abroad | EA Trade Link",
  description:
    "Chinese language, undergraduate, masters and PhD programmes at partner universities in China and Malaysia. Pick your level and see every programme you can apply to.",
}

export default async function ProgramsPage() {
  const [counts, { programs }] = await Promise.all([
    countByLevel(),
    fetchPrograms({}),
  ])

  const featured = programs.slice(0, 6)
  const total = programs.length

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="Study abroad"
        title="Pick your level to begin"
        description="Choose the level you want to study at and you will see every programme open for application, with the city, the subject and what the scholarship covers."
      />

      <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-6">
        <LevelTiles counts={counts} />
      </section>

      {featured.length > 0 && (
        <section
          className="relative"
          style={{ background: "rgba(8,15,42,0.6)", borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-white">Open for application now</h2>
                <p className="mt-1.5 text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {total} {total === 1 ? "programme" : "programmes"} across all levels
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => (
                <ProgramCard key={p.id} opp={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {total === 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-6">
          <div
            className="rounded-2xl p-10 text-center"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}
          >
            <GraduationCap className="mx-auto h-8 w-8" style={{ color: "rgba(255,255,255,0.3)" }} />
            <h2 className="mt-4 text-lg font-bold text-white">No programmes published yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
              You can still start an application — tell us the level and subject you
              want and we will match you to a suitable university and scholarship.
            </p>
            <Link
              href="/apply-to-china"
              className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.02]"
              style={{ background: "#D4AF37", color: "#05091a" }}
            >
              Start an application
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}
    </PublicShell>
  )
}
