import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { LevelList } from "@/components/public/level-tiles"
import { ProgramCard, programPictures } from "@/components/public/program-card"
import { fetchPrograms, countByLevel } from "@/lib/program-query"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Study Programmes Abroad",
  description:
    "Chinese language, undergraduate, masters and PhD programmes at partner universities in China and Malaysia. Pick your level and see every programme you can apply to.",
}

export default async function ProgramsPage() {
  const [counts, { programs }] = await Promise.all([countByLevel(), fetchPrograms({ take: 6 })])
  const pictures = programPictures(programs)

  return (
    <PublicShell>
      <PublicPageHeader
        title="Choose your level"
        description="Pick the level you want to study at and see every programme open for application."
      />

      <section className="site-wrap">
        <LevelList counts={counts} />
        <div className="site-rule" />
      </section>

      {programs.length > 0 && (
        <section className="site-wrap pt-14">
          <h2 className="site-h2 mb-6">
            Open now<span className="site-dot">.</span>
          </h2>
          <div className="site-grid">
            {programs.map((p, i) => (
              <ProgramCard key={p.id} opp={p} picture={pictures[i]} />
            ))}
          </div>
        </section>
      )}

      <section className="site-wrap pt-14">
        <p className="site-dim text-[15px]">
          Nothing that fits?{" "}
          <Link href="/apply-to-china" className="site-link ml-1">
            Start an application and we match you
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </p>
      </section>
    </PublicShell>
  )
}
