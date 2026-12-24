import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import {
  MapPin, Trophy, Users, CalendarDays, Globe, ArrowRight, ArrowLeft, GraduationCap,
} from "lucide-react"
import { PublicShell } from "@/components/public/public-shell"
import { ProgramCard } from "@/components/public/program-card"
import { db } from "@/lib/db"
import { STUDY_TYPE } from "@/lib/program-query"
import { STUDY_LEVELS } from "@/lib/study-levels"

export const dynamic = "force-dynamic"

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1562774053-701939374585?w=1600&auto=format&fit=crop&q=80"

async function getUniversity(slug: string) {
  return db.university.findFirst({
    where: { slug, isActive: true },
    include: {
      opportunities: {
        where: { isActive: true, type: STUDY_TYPE },
        orderBy: [{ isFeatured: "desc" }, { deadline: "asc" }],
        include: { university: { select: { slug: true, name: true, city: true, country: true, logoUrl: true } } },
      },
    },
  })
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const uni = await db.university.findFirst({
    where: { slug, isActive: true },
    select: { name: true, city: true, country: true, about: true },
  })
  if (!uni) return { title: "University | EA Trade Link" }
  return {
    title: `${uni.name} — Study in ${uni.city} | EA Trade Link`,
    description:
      uni.about?.slice(0, 155) ??
      `Programmes, scholarships and application support for ${uni.name} in ${uni.city}, ${uni.country}.`,
  }
}

export default async function UniversityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const uni = await getUniversity(slug)
  if (!uni) notFound()

  const programs = uni.opportunities
  const byLevel = STUDY_LEVELS.map((l) => ({
    level: l,
    items: programs.filter((p) => p.degreeLevel === l.value),
  })).filter((g) => g.items.length > 0)
  const unlevelled = programs.filter((p) => !p.degreeLevel)

  const facts = [
    uni.ranking ? { icon: Trophy, label: "National ranking", value: `#${uni.ranking}` } : null,
    uni.studentCount
      ? { icon: Users, label: "Students", value: uni.studentCount.toLocaleString() }
      : null,
    uni.foundedYear ? { icon: CalendarDays, label: "Founded", value: String(uni.foundedYear) } : null,
    { icon: GraduationCap, label: "Programmes", value: String(programs.length) },
  ].filter(Boolean) as { icon: React.ElementType; label: string; value: string }[]

  return (
    <PublicShell>
      {/* Cover */}
      <div className="relative h-56 w-full overflow-hidden sm:h-72">
        <Image
          src={uni.coverUrl || DEFAULT_COVER}
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, #05091a 8%, rgba(5,9,26,0.55) 55%, rgba(5,9,26,0.25))" }}
        />
        <div className="absolute inset-x-0 top-0 mx-auto max-w-7xl px-5 pt-5 sm:px-6">
          <Link
            href="/universities"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-white/80 backdrop-blur-sm transition-colors hover:text-white"
            style={{ background: "rgba(5,9,26,0.5)", border: "1px solid rgba(255,255,255,0.12)" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All universities
          </Link>
        </div>
      </div>

      {/* Identity */}
      <header className="mx-auto -mt-16 max-w-7xl px-5 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          {uni.logoUrl && (
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-2.5 shadow-xl"
            >
              <Image src={uni.logoUrl} alt="" width={72} height={72} className="h-full w-full object-contain" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-black leading-tight text-white sm:text-4xl">{uni.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px]" style={{ color: "rgba(255,255,255,0.55)" }}>
              {uni.chineseName && <span>{uni.chineseName}</span>}
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {uni.city}
                {uni.province && uni.province !== uni.city ? `, ${uni.province}` : ""}, {uni.country}
              </span>
              {uni.website && (
                <a
                  href={uni.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-1.5 transition-colors hover:text-white/80"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Official site
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Facts */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.label}
                className="rounded-xl px-4 py-3"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)" }}
              >
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide" style={{ color: "rgba(255,255,255,0.4)" }}>
                  <Icon className="h-3.5 w-3.5" />
                  {f.label}
                </p>
                <p className="mt-1 text-xl font-black text-white">{f.value}</p>
              </div>
            )
          })}
        </div>
      </header>

      {/* About */}
      {uni.about && (
        <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-6">
          <h2 className="text-lg font-bold text-white">About {uni.name}</h2>
          <div
            className="mt-3 max-w-3xl space-y-3 text-[14.5px] leading-relaxed"
            style={{ color: "rgba(255,255,255,0.58)" }}
          >
            {uni.about.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </section>
      )}

      {/* Programmes */}
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6">
        <h2 className="text-2xl font-black text-white">Programmes at this university</h2>
        <p className="mt-1.5 text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
          {programs.length === 0
            ? "No programmes are published for this school yet."
            : `${programs.length} ${programs.length === 1 ? "programme" : "programmes"} open for application.`}
        </p>

        {programs.length === 0 ? (
          <div
            className="mt-6 rounded-2xl p-10 text-center"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}
          >
            <p className="mx-auto max-w-md text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
              Tell us you want to study here and we will come back to you with the
              programmes and scholarships this university has open.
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
        ) : (
          <div className="mt-8 space-y-10">
            {byLevel.map(({ level, items }) => (
              <div key={level.slug}>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h3 className="flex items-center gap-2 text-[15px] font-bold text-white">
                    <level.icon className="h-4 w-4" style={{ color: "#D4AF37" }} />
                    {level.label}
                    <span className="text-[12px] font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
                      ({items.length})
                    </span>
                  </h3>
                  <Link
                    href={`/programs/${level.slug}`}
                    className="flex shrink-0 items-center gap-1 text-[12.5px] font-semibold transition-all hover:gap-1.5"
                    style={{ color: "#D4AF37" }}
                  >
                    All {level.short.toLowerCase()}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((p) => (
                    <ProgramCard key={p.id} opp={p} />
                  ))}
                </div>
              </div>
            ))}

            {unlevelled.length > 0 && (
              <div>
                <h3 className="mb-4 text-[15px] font-bold text-white">Other programmes</h3>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {unlevelled.map((p) => (
                    <ProgramCard key={p.id} opp={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </PublicShell>
  )
}
