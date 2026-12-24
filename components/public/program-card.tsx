import Link from "next/link"
import Image from "next/image"
import { levelLabel } from "@/lib/study-levels"
import { parseFinancialModel } from "@/lib/financial-model"

const LEVEL_IMAGE: Record<string, string> = {
  LANGUAGE:    "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=900&auto=format&fit=crop&q=80",
  BACHELOR:    "https://images.unsplash.com/photo-1562774053-701939374585?w=900&auto=format&fit=crop&q=80",
  MASTER:      "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?w=900&auto=format&fit=crop&q=80",
  PHD:         "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=900&auto=format&fit=crop&q=80",
  CERTIFICATE: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=900&auto=format&fit=crop&q=80",
}
const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1562774053-701939374585?w=900&auto=format&fit=crop&q=80"

export interface ProgramCardProps {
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
export function ProgramCard({ opp }: ProgramCardProps) {
  // The school's photo, never the programme's poster (Nino, 2026-12-24: no banner-like pictures)
  const img = opp.university?.coverUrl || LEVEL_IMAGE[opp.degreeLevel ?? ""] || DEFAULT_IMAGE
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
