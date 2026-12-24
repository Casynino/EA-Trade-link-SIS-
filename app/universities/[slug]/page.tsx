import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicEmpty } from "@/components/public/public-shell"
import { ProgramCard } from "@/components/public/program-card"
import { db } from "@/lib/db"
import { STUDY_TYPE } from "@/lib/program-query"
import { STUDY_LEVELS } from "@/lib/study-levels"

export const dynamic = "force-dynamic"

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1562774053-701939374585?w=2000&auto=format&fit=crop&q=80"

async function getUniversity(slug: string) {
  return db.university.findFirst({
    where: { slug, isActive: true },
    include: {
      opportunities: {
        where: { isActive: true, type: STUDY_TYPE },
        orderBy: [{ isFeatured: "desc" }, { deadline: "asc" }],
        include: {
          university: { select: { slug: true, name: true, city: true, country: true, logoUrl: true } },
        },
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
  if (!uni) return { title: "University" }
  return {
    title: `${uni.name}, ${uni.city}`,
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
  const other = programs.filter((p) => !STUDY_LEVELS.some((l) => l.value === p.degreeLevel))

  // One plain line of facts, only the ones the admin filled in.
  const facts = [
    uni.ranking ? `Ranked #${uni.ranking} in ${uni.country}` : null,
    uni.foundedYear ? `Founded ${uni.foundedYear}` : null,
    uni.studentCount ? `${uni.studentCount.toLocaleString("en-GB")} students` : null,
  ].filter(Boolean)

  return (
    <PublicShell overHero>
      {/* The campus, full width, with the name over its dark foot */}
      <section className="relative flex min-h-[420px] flex-col justify-end overflow-hidden" style={{ height: "min(72svh, 620px)" }}>
        <Image src={uni.coverUrl || DEFAULT_COVER} alt="" fill priority sizes="100vw" className="object-cover" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, #070b1c 3%, rgba(7,11,28,0.7) 38%, rgba(7,11,28,0.15) 66%, rgba(7,11,28,0.55) 100%)",
          }}
          aria-hidden
        />
        <div className="site-wrap relative pb-8">
          <div className="flex items-end gap-4">
            {uni.logoUrl && (
              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 sm:h-20 sm:w-20">
                <Image src={uni.logoUrl} alt="" width={72} height={72} className="h-full w-full object-contain" />
              </span>
            )}
            <div className="min-w-0">
              <h1 className="site-h1">{uni.name}</h1>
              <p className="mt-2 text-[15px]" style={{ color: "rgba(243,241,234,0.85)" }}>
                {uni.chineseName ? `${uni.chineseName} · ` : ""}
                {uni.city}
                {uni.province && uni.province !== uni.city ? `, ${uni.province}` : ""}, {uni.country}
              </p>
            </div>
          </div>
        </div>
      </section>

      {(facts.length > 0 || uni.about || uni.website) && (
        <section className="site-wrap pt-8">
          {facts.length > 0 && <p className="text-[15px] font-medium">{facts.join(" · ")}</p>}
          {uni.about && (
            <div className="site-dim mt-4 max-w-2xl space-y-3 text-[15.5px] leading-relaxed">
              {uni.about.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          )}
          {uni.website && (
            <p className="mt-5">
              <a href={uni.website} target="_blank" rel="noopener noreferrer nofollow" className="site-link">
                Official website
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </p>
          )}
        </section>
      )}

      {programs.length === 0 ? (
        <section className="site-wrap pt-12">
          <PublicEmpty
            title="Programmes for this school are being added"
            text="Tell us you want to study here and we come back to you with what is open."
          >
            <Link href="/apply-to-china" className="site-btn">
              Start an application
              <ArrowRight className="h-4 w-4" />
            </Link>
          </PublicEmpty>
        </section>
      ) : (
        <>
          {byLevel.map(({ level, items }) => (
            <section key={level.slug} className="site-wrap pt-12">
              <h2 className="site-h2 mb-6">
                {level.label}
                <span className="site-dot">.</span>
              </h2>
              <div className="site-grid">
                {items.map((p) => (
                  <ProgramCard key={p.id} opp={p} />
                ))}
              </div>
            </section>
          ))}
          {other.length > 0 && (
            <section className="site-wrap pt-12">
              <h2 className="site-h2 mb-6">
                Other programmes<span className="site-dot">.</span>
              </h2>
              <div className="site-grid">
                {other.map((p) => (
                  <ProgramCard key={p.id} opp={p} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </PublicShell>
  )
}
