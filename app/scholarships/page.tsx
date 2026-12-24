import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Award, Plane, Wallet, BookOpen } from "lucide-react"
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell"
import { ProgramCard } from "@/components/public/program-card"
import { ProgramFilterBar } from "@/components/public/program-filter-bar"
import { fetchPrograms } from "@/lib/program-query"
import { STUDY_LEVELS } from "@/lib/study-levels"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Scholarships to Study in China | EA Trade Link",
  description:
    "Fully and partly funded scholarships at Chinese universities — tuition, accommodation, monthly stipend and flights. See what is open and apply through EA Trade Link.",
}

const COVERS = [
  { icon: BookOpen, label: "Tuition",         note: "Paid in full on a full scholarship" },
  { icon: Wallet,   label: "Monthly stipend", note: "Living allowance paid to you" },
  { icon: Award,    label: "Accommodation",   note: "On-campus room, often free" },
  { icon: Plane,    label: "Flights",         note: "On selected programmes" },
]

export default async function ScholarshipsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; field?: string; city?: string; funding?: string; level?: string }>
}) {
  const sp = await searchParams
  const { programs, cities, fields, totalForLevel } = await fetchPrograms({
    scholarshipOnly: true,
    level: sp.level,
    q: sp.q,
    field: sp.field,
    city: sp.city,
    funding: sp.funding,
  })

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="Funded study"
        title="Scholarships in China"
        description="Every scholarship place we currently have open. Each card tells you what it covers before you click, so you only apply to what actually fits you."
      />

      <section className="mx-auto max-w-7xl px-5 pb-10 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COVERS.map((c) => {
            const Icon = c.icon
            return (
              <div
                key={c.label}
                className="rounded-xl px-4 py-3.5"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)" }}
              >
                <p className="flex items-center gap-2 text-[13.5px] font-bold text-white">
                  <Icon className="h-4 w-4 shrink-0" style={{ color: "#D4AF37" }} />
                  {c.label}
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {c.note}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-6">
        <div className="mb-5 flex flex-wrap gap-2">
          <Link
            href="/scholarships"
            className="rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
            style={
              !sp.level
                ? { background: "#D4AF37", color: "#05091a" }
                : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)" }
            }
          >
            All levels
          </Link>
          {STUDY_LEVELS.map((l) => (
            <Link
              key={l.slug}
              href={`/scholarships?level=${l.value}`}
              className="rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
              style={
                sp.level === l.value
                  ? { background: "#D4AF37", color: "#05091a" }
                  : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)" }
              }
            >
              {l.label}
            </Link>
          ))}
        </div>

        <ProgramFilterBar cities={cities} fields={fields} />

        <p className="mb-5 mt-5 text-[13px]" style={{ color: "rgba(255,255,255,0.45)" }}>
          Showing <span className="font-semibold text-white/75">{programs.length}</span>{" "}
          {programs.length === 1 ? "scholarship" : "scholarships"}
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
            <Award className="mx-auto h-8 w-8" style={{ color: "rgba(255,255,255,0.3)" }} />
            <h2 className="mt-4 text-lg font-bold text-white">
              {totalForLevel === 0 ? "No scholarships published right now" : "Nothing matches those filters"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
              Start an application anyway — we receive new scholarship places through
              the year and will match you to one that fits your level and subject.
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
        )}
      </section>
    </PublicShell>
  )
}
