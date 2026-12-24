import Link from "next/link"
import Image from "next/image"

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1562774053-701939374585?w=900&auto=format&fit=crop&q=80"

export interface UniversityCardProps {
  uni: {
    slug: string
    name: string
    city: string
    country: string
    coverUrl?: string | null
    ranking?: number | null
  }
  programCount?: number
}

export function UniversityCard({ uni, programCount = 0 }: UniversityCardProps) {
  return (
    <Link href={`/universities/${uni.slug}`} className="group block">
      <div className="site-photo aspect-[4/3]">
        <Image
          src={uni.coverUrl || DEFAULT_COVER}
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 33vw"
        />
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
