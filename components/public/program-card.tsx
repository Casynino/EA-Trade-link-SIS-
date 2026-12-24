import Link from "next/link"
import Image from "next/image"
import { levelLabel } from "@/lib/study-levels"
import { parseFinancialModel } from "@/lib/financial-model"

// The pictures programme cards use: African students, campuses, libraries, lecture halls. A list
// hands them out in turn, so no two cards in it show the same one (Nino, 2026-12-24: "why use the
// same pic"). The school's own catalogue photo is NOT used here: many are a dormitory room or a
// cupboard ("you can't use a cabinet as a picture there, this is all about universities").
const PICTURES = [
  "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1568792923760-d70635a89fdc?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1562774053-701939374585?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1529390079861-591de354faf5?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1607237138185-eedd9c632b0b?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1564981797816-1043664bf78d?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1627556704302-624286467c65?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=900&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=900&auto=format&fit=crop&q=80",
]

/** One picture per programme of a list, none used twice until the set runs out. */
export function programPictures(list: unknown[]): string[] {
  return list.map((_, i) => PICTURES[i % PICTURES.length])
}

export interface ProgramCardProps {
  /** The picture a list chose for this card (see programPictures). */
  picture?: string
  opp: {
    id: string
    title: string
    organization: string
    location: string
    degreeLevel?: string | null
    imageUrl?: string | null
    deadline?: Date | null
    tuitionCovered?: boolean
    livingAllowance?: boolean
    coverageType?: string | null
    financialModel?: string | null
    university?: { slug: string; name: string; city: string; country: string; logoUrl: string | null; coverUrl?: string | null } | null
  }
}

/** What the funding is, in two or three plain words. Null when self-funded. */
export function fundingWords(opp: ProgramCardProps["opp"]): string | null {
  const type = parseFinancialModel(opp.financialModel)?.fundingType
  if (type === "FULLY_COVERED") return "Full scholarship"
  if (type === "PARTIALLY_COVERED") return "Partial scholarship"
  if (type === "SELF_FUNDED") return null
  if ((opp.tuitionCovered && opp.livingAllowance) || opp.coverageType === "Full") return "Full scholarship"
  if (opp.tuitionCovered || opp.coverageType === "Partial") return "Partial scholarship"
  return null
}

function closingWords(deadline?: Date | null): string | null {
  if (!deadline) return null
  const d = new Date(deadline)
  if (d.getTime() < Date.now()) return "Closed"
  return `Closes ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
}

/** A programme in any list: photo, name, where, and what it costs you. */
export function ProgramCard({ opp, picture }: ProgramCardProps) {
  const img = picture ?? PICTURES[opp.id.length % PICTURES.length]
  // Photos kept on a partner's own server are shown as they are, not resized by us.
  const direct = !/images\.unsplash\.com|blob\.vercel-storage\.com|utfs\.io|ufs\.sh|uploadthing\.com/.test(img)
  const school = opp.university?.name ?? opp.organization
  const place = opp.university ? `${opp.university.city}, ${opp.university.country}` : opp.location
  const funding = fundingWords(opp)
  const closing = closingWords(opp.deadline)

  return (
    <Link href={`/opportunities/${opp.id}`} className="group block">
      <div className="site-photo aspect-[4/3]">
        <Image
          src={img}
          alt=""
          fill
          unoptimized={direct}
          className="object-cover object-top"
          sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
      <h3 className="mt-3.5 line-clamp-2 text-[16px] font-semibold leading-snug">{opp.title}</h3>
      <p className="site-dim mt-1 line-clamp-1 text-[13.5px]">
        {school} · {place}
      </p>
      <p className="mt-1.5 text-[13.5px]">
        <span className={funding ? "site-gold font-medium" : "site-dim"}>{funding ?? levelLabel(opp.degreeLevel)}</span>
        {funding && <span className="site-faint"> · {levelLabel(opp.degreeLevel)}</span>}
        {closing && <span className="site-faint"> · {closing}</span>}
      </p>
    </Link>
  )
}
