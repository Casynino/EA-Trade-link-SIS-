import Link from "next/link"
import Image from "next/image"
import { MapPin, ArrowRight, Trophy } from "lucide-react"

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80"

export interface UniversityCardProps {
  uni: {
    slug: string
    name: string
    chineseName?: string | null
    city: string
    province?: string | null
    coverUrl?: string | null
    logoUrl?: string | null
    ranking?: number | null
    isFeatured?: boolean
  }
  programCount?: number
}

export function UniversityCard({ uni, programCount }: UniversityCardProps) {
  return (
    <Link href={`/universities/${uni.slug}`} className="group block h-full">
      <article
        className="flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)" }}
      >
        <div className="relative h-36 shrink-0 overflow-hidden">
          <Image
            src={uni.coverUrl || DEFAULT_COVER}
            alt=""
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

          {uni.ranking && (
            <span
              className="absolute right-3 top-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm"
              style={{ background: "rgba(212,175,55,0.9)", color: "#05091a" }}
            >
              <Trophy className="h-3 w-3" />#{uni.ranking} in China
            </span>
          )}

          {/* Logo sits over the cover, like a real school profile */}
          {uni.logoUrl && (
            <span
              className="absolute -bottom-6 left-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-lg"
            >
              <Image src={uni.logoUrl} alt="" width={48} height={48} className="h-full w-full object-contain" />
            </span>
          )}
        </div>

        <div className={`flex flex-1 flex-col gap-2 p-4 ${uni.logoUrl ? "pt-8" : ""}`}>
          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-white/90 transition-colors group-hover:text-white">
            {uni.name}
          </h3>
          {uni.chineseName && (
            <p className="text-[12px]" style={{ color: "rgba(255,255,255,0.35)" }}>
              {uni.chineseName}
            </p>
          )}

          <p
            className="mt-auto flex items-center gap-1.5 pt-1 text-[12.5px]"
            style={{ color: "rgba(255,255,255,0.5)" }}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {uni.city}
            {uni.province && uni.province !== uni.city ? `, ${uni.province}` : ""}
          </p>

          <div
            className="flex items-center justify-between pt-2.5"
            style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
          >
            <span className="text-[12px] font-medium" style={{ color: "rgba(255,255,255,0.45)" }}>
              {programCount ?? 0} {programCount === 1 ? "programme" : "programmes"}
            </span>
            <span
              className="flex items-center gap-1 text-[12px] font-semibold transition-all group-hover:gap-1.5"
              style={{ color: "#D4AF37" }}
            >
              View school
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  )
}
