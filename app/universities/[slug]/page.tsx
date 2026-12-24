import type { Metadata } from "next"
import { schoolCover } from "@/lib/school-photo"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { PublicShell, PublicEmpty } from "@/components/public/public-shell"
import { ProgramRow, ProgramList } from "@/components/public/program-row"
import { db } from "@/lib/db"
import { STUDY_TYPE, countByLevel } from "@/lib/program-query"
import { STUDY_LEVELS } from "@/lib/study-levels"

export const dynamic = "force-dynamic"

/** How many programmes of each level show here before "see all". */
const PER_LEVEL = 6

/** Photos we host can fill the screen; a partner's own small photo sits beside the text. */
const isOurs = (url: string) => /images\.unsplash\.com|blob\.vercel-storage\.com|utfs\.io|ufs\.sh|uploadthing\.com/.test(url)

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
  const uni = await db.university.findFirst({ where: { slug, isActive: true } })
  if (!uni) notFound()

  const counts = await countByLevel({ universityId: uni.id })
  const levels = STUDY_LEVELS.filter((l) => (counts[l.value] ?? 0) > 0)
  const groups = await Promise.all(
    levels.map(async (level) => ({
      level,
      total: counts[level.value],
      items: await db.opportunity.findMany({
        where: { universityId: uni.id, isActive: true, type: STUDY_TYPE, degreeLevel: level.value },
        orderBy: [{ isFeatured: "desc" }, { coverageType: { sort: "asc", nulls: "last" } }, { deadline: { sort: "asc", nulls: "last" } }, { title: "asc" }],
        take: PER_LEVEL,
        include: {
          university: { select: { slug: true, name: true, city: true, country: true, logoUrl: true, coverUrl: true } },
        },
      }),
    }))
  )
  const totalProgrammes = Object.values(counts).reduce((n, c) => n + c, 0)

  const place = `${uni.city}${uni.province && uni.province !== uni.city ? `, ${uni.province}` : ""}, ${uni.country}`
  // One plain line of facts, only the ones we actually hold.
  const facts = [
    uni.ranking ? `Ranked #${uni.ranking} in ${uni.country}` : null,
    uni.foundedYear ? `Founded ${uni.foundedYear}` : null,
    uni.studentCount ? `${uni.studentCount.toLocaleString("en-GB")} students` : null,
    totalProgrammes ? `${totalProgrammes.toLocaleString("en-GB")} ${totalProgrammes === 1 ? "programme" : "programmes"} open` : null,
  ].filter(Boolean)
  // Two or three sentences up front; the rest stays behind "Read more".
  const about = (uni.about ?? "").trim()
  const sentences = about.match(/[^.!?]+[.!?]+(?=\s|[A-Z]|$)/g) ?? (about ? [about] : [])
  let lead = ""
  for (const sentence of sentences) {
    if (lead && (lead + sentence).length > 330) break
    lead += sentence
  }
  lead = lead.trim()
  const paragraphs = about.slice(lead.length).trim().split(/\n{2,}/).map((x) => x.trim()).filter(Boolean)
  const cover = schoolCover(uni.coverUrl)
  const bigCover = cover && isOurs(cover) ? cover : null
  let gallery: string[] = []
  try {
    const parsed = JSON.parse(uni.gallery || "[]")
    if (Array.isArray(parsed)) gallery = parsed.filter((u): u is string => typeof u === "string" && u !== uni.coverUrl)
  } catch {
    gallery = []
  }
  const sidePhoto = cover && !bigCover ? cover : null

  const logo = uni.logoUrl && (
    <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 sm:h-20 sm:w-20">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={uni.logoUrl} alt="" className="h-full w-full object-contain" />
    </span>
  )
  const heading = (
    <div className="flex items-end gap-4">
      {logo}
      <div className="min-w-0">
        <h1 className="site-h1">{uni.name}</h1>
        <p className="mt-2 text-[15px]" style={{ color: "rgba(243,241,234,0.85)" }}>
          {uni.chineseName ? `${uni.chineseName} · ` : ""}
          {place}
        </p>
      </div>
    </div>
  )

  return (
    <PublicShell overHero={Boolean(bigCover)}>
      {bigCover ? (
        // The campus, full width, with the name over its dark foot
        <section className="relative flex min-h-[420px] flex-col justify-end overflow-hidden" style={{ height: "min(72svh, 620px)" }}>
          <Image src={bigCover} alt="" fill priority sizes="100vw" className="object-cover" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, #070b1c 3%, rgba(7,11,28,0.7) 38%, rgba(7,11,28,0.15) 66%, rgba(7,11,28,0.55) 100%)",
            }}
            aria-hidden
          />
          <div className="site-wrap relative pb-8">{heading}</div>
        </section>
      ) : (
        <section className="site-wrap pt-10 sm:pt-14">{heading}</section>
      )}

      {(facts.length > 0 || lead || uni.website || sidePhoto) && (
        <section className="site-wrap pt-8">
          <div className={sidePhoto ? "grid gap-8 lg:grid-cols-[1fr_minmax(0,440px)] lg:items-start" : ""}>
            <div>
              {facts.length > 0 && <p className="text-[15px] font-medium leading-relaxed">{facts.join(" · ")}</p>}
              {lead && (
                <div className="site-dim mt-4 max-w-2xl text-[15.5px] leading-relaxed">
                  <p>{lead}</p>
                  {paragraphs.length > 0 && (
                    <details className="mt-3">
                      <summary className="site-gold cursor-pointer text-[14.5px] font-medium">Read more</summary>
                      <div className="mt-3 space-y-3">
                        {paragraphs.map((para, i) => (
                          <p key={i}>{para}</p>
                        ))}
                      </div>
                    </details>
                  )}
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
            </div>
            {sidePhoto && (
              <div className="site-photo aspect-[5/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sidePhoto} alt="" className="h-full w-full object-cover" />
              </div>
            )}
          </div>
        </section>
      )}

      {uni.videoUrl && (
        <section id="video" className="site-wrap scroll-mt-24 pt-12">
          <h2 className="site-h2 mb-5">
            See the campus<span className="site-dot">.</span>
          </h2>
          <div className="site-photo aspect-video max-w-3xl">
            <video
              controls
              playsInline
              preload="none"
              poster={uni.videoPosterUrl ?? undefined}
              className="h-full w-full bg-black object-contain"
            >
              <source src={uni.videoUrl} />
            </video>
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <section className="site-wrap pt-10">
          {!uni.videoUrl && (
            <h2 className="site-h2 mb-5">
              See the campus<span className="site-dot">.</span>
            </h2>
          )}
          <div className="site-rail" style={{ gridAutoColumns: "min(78%, 340px)" }}>
            {gallery.slice(0, 6).map((src) => (
              <div key={src} className="site-photo aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </section>
      )}

      {groups.length === 0 ? (
        <section className="site-wrap pt-12">
          <PublicEmpty
            title="Ask us about this school"
            text="No programme is listed for it right now. Tell us what you want to study here and we come back to you with what is open."
          >
            <Link href="/apply-to-china" className="site-btn">
              Start an application
              <ArrowRight className="h-4 w-4" />
            </Link>
          </PublicEmpty>
        </section>
      ) : (
        groups.map(({ level, items, total }) => (
          <section key={level.slug} className="site-wrap pt-12">
            <div className="mb-3 flex items-end justify-between gap-4">
              <h2 className="site-h2">
                {level.label}
                <span className="site-dot">.</span>
              </h2>
              {total > items.length && (
                <Link href={`/programs/${level.slug}?university=${encodeURIComponent(uni.slug)}`} className="site-link shrink-0">
                  All {total.toLocaleString("en-GB")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            <ProgramList>
              {items.map((p) => (
                <ProgramRow key={p.id} opp={p} showLevel={false} />
              ))}
            </ProgramList>
            <div className="site-rule" />
          </section>
        ))
      )}
    </PublicShell>
  )
}
