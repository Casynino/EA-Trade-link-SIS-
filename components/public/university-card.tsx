import Link from "next/link"
import { schoolCover } from "@/lib/school-photo"
import Image from "next/image"

export interface UniversityCardProps {
  uni: {
    slug: string
    name: string
    city: string
    country: string
    coverUrl?: string | null
    logoUrl?: string | null
    ranking?: number | null
  }
  programCount?: number
}

export function UniversityCard({ uni, programCount = 0 }: UniversityCardProps) {
  const cover = schoolCover(uni.coverUrl)
  return (
    <Link href={`/universities/${uni.slug}`} className="group block">
      <div className="site-photo flex aspect-[4/3] items-center justify-center">
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            unoptimized
            className="object-cover"
            sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : uni.logoUrl ? (
          // No campus photo yet: the school's own mark on a plain plate.
          <span className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-white p-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={uni.logoUrl} alt="" loading="lazy" className="h-full w-full object-contain" />
          </span>
        ) : (
          <span className="site-faint text-[40px] font-semibold">{uni.name.slice(0, 1)}</span>
        )}
      </div>
      <h3 className="mt-3.5 line-clamp-2 text-[16px] font-semibold leading-snug">{uni.name}</h3>
      <p className="site-dim mt-1 text-[13.5px]">
        {uni.city}, {uni.country}
      </p>
      <p className="site-faint mt-1.5 text-[13.5px]">
        {programCount} {programCount === 1 ? "programme" : "programmes"}
        {uni.ranking ? ` · Ranked #${uni.ranking} in ${uni.country}` : ""}
      </p>
    </Link>
  )
}

/** A school as one compact line, for the full list of hundreds of schools. */
export function UniversityRow({ uni, programCount = 0 }: UniversityCardProps) {
  return (
    <li className="site-rule">
      <Link href={`/universities/${uni.slug}`} className="group flex items-center gap-3.5 py-3.5">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-[15px] font-semibold"
          style={uni.logoUrl ? { background: "#fff" } : { background: "var(--panel)", border: "1px solid var(--line)", color: "var(--dim)" }}
          aria-hidden
        >
          {uni.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={uni.logoUrl} alt="" loading="lazy" className="h-full w-full object-contain p-1" />
          ) : (
            uni.name.slice(0, 1)
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[15.5px] font-semibold leading-snug transition-colors group-hover:text-[color:var(--gold)]">
            {uni.name}
          </span>
          <span className="site-dim mt-0.5 block text-[13.5px]">
            {uni.city}, {uni.country}
          </span>
          <span className="mt-0.5 block text-[13px]">
            <span className={programCount > 0 ? "site-gold font-medium" : "site-faint"}>
              {programCount > 0 ? `${programCount.toLocaleString("en-GB")} ${programCount === 1 ? "programme" : "programmes"}` : "On request"}
            </span>
            {uni.ranking ? <span className="site-faint"> · Ranked #{uni.ranking} in {uni.country}</span> : null}
          </span>
        </span>
      </Link>
    </li>
  )
}
