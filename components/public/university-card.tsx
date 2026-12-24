import Link from "next/link"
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
  return (
    <Link href={`/universities/${uni.slug}`} className="group block">
      <div className="site-photo flex aspect-[4/3] items-center justify-center">
        {uni.coverUrl ? (
          <Image
            src={uni.coverUrl}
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
