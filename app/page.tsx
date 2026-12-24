import Link from "next/link"
import { HIDDEN_COVERS } from "@/lib/school-photo"
import { ArrowRight } from "lucide-react"
import { db } from "@/lib/db"
import { PublicShell } from "@/components/public/public-shell"
import { Hero, type HeroSlide } from "@/components/public/hero"
import { Reveal } from "@/components/public/reveal"
import { LevelList } from "@/components/public/level-tiles"
import { ProgramCard, programPictures } from "@/components/public/program-card"
import { UniversityCard } from "@/components/public/university-card"
import { ListingCard } from "@/components/public/listing-card"
import { fetchPrograms, countByLevel, STUDY_TYPE } from "@/lib/program-query"
import { BUSINESS_SERVICES } from "@/lib/business-services"

export const dynamic = "force-dynamic"

const EVENT_TYPES = ["CANTON_FAIR", "TRADE_EXHIBITION", "CONFERENCE"]

function SectionHead({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="site-h2">
        {title}
        <span className="site-dot">.</span>
      </h2>
      {href && link && (
        <Link href={href} className="site-link shrink-0">
          {link}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  )
}

export default async function HomePage() {
  const [levelCounts, { programs }, universities, typeCounts, jobs, campusVideos] = await Promise.all([
    countByLevel(),
    fetchPrograms({ take: 6 }),
    db.university.findMany({
      where: { isActive: true, AND: [{ coverUrl: { not: null } }, { coverUrl: { notIn: HIDDEN_COVERS } }] },
      orderBy: [{ isFeatured: "desc" }, { opportunities: { _count: "desc" } }, { name: "asc" }],
      take: 3,
      include: { _count: { select: { opportunities: { where: { isActive: true, type: STUDY_TYPE } } } } },
    }),
    db.opportunity.groupBy({ by: ["type"], where: { isActive: true }, _count: true }),
    db.opportunity.findMany({
      where: { isActive: true, type: "JOB" },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 3,
    }),
    db.university.findMany({
      where: { isActive: true, videoUrl: { not: null }, videoPosterUrl: { not: null } },
      orderBy: [{ isFeatured: "desc" }, { opportunities: { _count: "desc" } }, { name: "asc" }],
      take: 6,
      select: { id: true, slug: true, name: true, city: true, country: true, videoPosterUrl: true },
    }),
  ])

  const byType = Object.fromEntries(typeCounts.map((c) => [c.type, c._count])) as Record<string, number>
  const eventCount = EVENT_TYPES.reduce((n, t) => n + (byType[t] ?? 0), 0)

  // Each side of the business gets the whole screen in turn. A slide only
  // shows while there is something real behind it.
  const slides: HeroSlide[] = [
    {
      title: "Study abroad",
      accent: "on a scholarship",
      line: "Universities in China and Malaysia. Pick a programme and we handle the application.",
      href: "/programs",
      link: "See programmes",
    },
    {
      // two lines of capitals of about the same length and a gold line that fits under them, like STUDY / ABROAD: every slide is two short lines of capitals (8 letters at most) and a gold line, so all slides look the same (Nino, 2026-12-24)
      title: "Business in China",
      accent: "the easy way",
      line: "Business visa, factory visits and product sourcing, arranged for you from Tanzania.",
      href: "/business",
      link: "Business services",
    },
    ...(eventCount > 0
      ? [
          {
            title: "Canton Fair",
            // short, so it sits under FAIR and is not longer than the capitals (Nino, 2026-12-24)
            accent: "and events",
            line: "Registration, interpreter and hotel for the fairs that matter to your business.",
            href: "/business/events",
            link: "See events",
          },
        ]
      : []),
    ...(jobs.length > 0
      ? [
          {
            title: "Work in China",
            accent: "and internships",
            line: "Jobs and internships open to East Africans.",
            href: "/jobs",
            link: "See open jobs",
            // the third film still gets its turn when no fair is listed
          },
        ]
      : []),
  ]

  const pictures = programPictures(programs.slice(0, 6))

  return (
    <PublicShell overHero>
      <Hero slides={slides} />

      {/* Study: level first, because that is the first thing a student knows */}
      <Reveal as="section" className="site-wrap pt-14 sm:pt-20">
        <SectionHead title="Choose your level" />
        <LevelList counts={levelCounts} />
        <div className="site-rule" />
      </Reveal>

      {programs.length > 0 && (
        <Reveal as="section" className="site-wrap pt-14 sm:pt-20">
          <SectionHead title="Open now" href="/programs" link="All programmes" />
          <div className="site-rail">
            {programs.slice(0, 6).map((p, i) => (
              <ProgramCard key={p.id} opp={p} picture={pictures[i]} />
            ))}
          </div>
        </Reveal>
      )}

      {universities.length > 0 && (
        <Reveal as="section" className="site-wrap pt-14 sm:pt-20">
          <SectionHead title="Universities" href="/universities" link="All universities" />
          <div className="site-rail">
            {universities.map((u) => (
              <UniversityCard key={u.id} uni={u} programCount={u._count.opportunities} />
            ))}
          </div>
        </Reveal>
      )}

      {campusVideos.length > 0 && (
        <Reveal as="section" className="site-wrap pt-14 sm:pt-20">
          <SectionHead title="See the campus" href="/universities" link="All universities" />
          <div className="site-rail">
            {campusVideos.map((u) => (
              <Link key={u.id} href={`/universities/${u.slug}#video`} className="group block">
                <div className="site-photo aspect-video">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u.videoPosterUrl ?? ""} alt="" loading="lazy" className="h-full w-full object-cover" />
                  <span
                    className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-full"
                    style={{ background: "var(--gold)", color: "#070b1c" }}
                    aria-hidden
                  >
                    <svg viewBox="0 0 24 24" className="ml-0.5 h-3.5 w-3.5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  </span>
                </div>
                <h3 className="mt-3.5 line-clamp-1 text-[16px] font-semibold leading-snug">{u.name}</h3>
                <p className="site-dim mt-1 text-[13.5px]">
                  {u.city}, {u.country} · Video
                </p>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      {/* Business: a numbered list, one line each */}
      <Reveal as="section" className="site-wrap pt-14 sm:pt-20">
        <SectionHead title="For business" href="/business" link="All services" />
        <ol>
          {BUSINESS_SERVICES.map((s, i) => {
            const open = s.types.reduce((n, t) => n + (byType[t] ?? 0), 0)
            return (
              <li key={s.slug} className="site-rule">
                <Link href={`/business/${s.slug}`} className="group flex min-h-[76px] items-center gap-4 py-3.5 sm:gap-6">
                  <span className="site-faint w-7 shrink-0 text-[13px] tabular-nums">0{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-semibold transition-colors group-hover:text-[color:var(--gold)]">
                      {s.label}
                    </span>
                    <span className="site-dim mt-0.5 line-clamp-1 block text-[13.5px]">{s.blurb}</span>
                  </span>
                  <span className="site-dim flex shrink-0 items-center gap-2.5 text-[13.5px]">
                    <span className="hidden sm:inline">{open > 0 ? `${open} open` : "On request"}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
        <div className="site-rule" />
      </Reveal>

      {jobs.length > 0 && (
        <Reveal as="section" className="site-wrap pt-14 sm:pt-20">
          <SectionHead title="Jobs in China" href="/jobs" link="All jobs" />
          <div className="site-rail">
            {jobs.map((j) => (
              <ListingCard key={j.id} opp={j} />
            ))}
          </div>
        </Reveal>
      )}

      {/* One closing ask, for the student who found nothing that fits */}
      <Reveal as="section" className="site-wrap pt-14 sm:pt-20">
        <div className="site-rule pt-10 sm:pt-14">
          <h2 className="site-display text-[clamp(2rem,8vw,3.5rem)]">
            Not sure
            <br />
            what fits<span className="site-dot">?</span>
          </h2>
          <p className="site-serif mt-1 text-[clamp(1.5rem,5.6vw,2.4rem)] leading-tight">we find it for you</p>
          <p className="site-dim mt-4 max-w-md text-[15.5px] leading-relaxed">
            Tell us what you want to study. We match you to a school and a scholarship.
          </p>
          <Link href="/apply-to-china" className="site-link mt-6 text-[16px] font-semibold">
            Start an application
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </PublicShell>
  )
}
