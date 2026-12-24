import Link from "next/link"
import Image from "next/image"
import { MapPin, Clock, Languages, ArrowRight, Building2 } from "lucide-react"
import { levelLabel } from "@/lib/study-levels"
import { parseFinancialModel, FUNDING_TYPE_META } from "@/lib/financial-model"

const LEVEL_IMAGE: Record<string, string> = {
  LANGUAGE:    "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop&q=80",
  BACHELOR:    "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80",
  MASTER:      "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?w=800&auto=format&fit=crop&q=80",
  PHD:         "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&auto=format&fit=crop&q=80",
  CERTIFICATE: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=800&auto=format&fit=crop&q=80",
}
const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1545987796-200677ee1011?w=800&auto=format&fit=crop&q=80"

function daysLeft(deadline: Date | null | undefined): number | null {
  if (!deadline) return null
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000)
}

export interface ProgramCardProps {
  opp: {
    id: string
    title: string
    organization: string
    location: string
    degreeLevel?: string | null
    fieldOfStudy?: string | null
    imageUrl?: string | null
    deadline?: Date | null
    tuitionCovered?: boolean
    livingAllowance?: boolean
    flightTicket?: boolean
    coverageType?: string | null
    financialModel?: string | null
    isFeatured?: boolean
    university?: { slug: string; name: string; city: string; country: string; logoUrl: string | null } | null
  }
}

/**
 * The card a student sees in every programme list. Shows the handful of facts
 * that actually decide whether they click: school, city, level, funding.
 */
export function ProgramCard({ opp }: ProgramCardProps) {
  const img =
    opp.imageUrl ||
    LEVEL_IMAGE[opp.degreeLevel ?? ""] ||
    DEFAULT_IMAGE

  const fm = parseFinancialModel(opp.financialModel)
  const funding = fm?.fundingType ? FUNDING_TYPE_META[fm.fundingType] : null

  // Fall back to the legacy boolean flags when no financial model is set.
  const legacyFull = opp.tuitionCovered && opp.livingAllowance
  const fundingLabel =
    funding?.label ??
    (legacyFull ? "Fully Covered" : opp.tuitionCovered ? "Tuition Covered" : null)
  const fundingColor = funding?.color ?? (legacyFull ? "#34d399" : "#60a5fa")
  const fundingBg = funding?.bg ?? (legacyFull ? "rgba(52,211,153,0.12)" : "rgba(96,165,250,0.12)")

  const days = daysLeft(opp.deadline)
  const isUrgent = days !== null && days >= 0 && days <= 21
  const isClosed = days !== null && days < 0

  const schoolName = opp.university?.name ?? opp.organization
  const city = opp.university ? `${opp.university.city}, ${opp.university.country}` : opp.location

  return (
    <Link href={`/opportunities/${opp.id}`} className="group block h-full">
      <article
        className="flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)" }}
      >
        {/* Image */}
        <div className="relative h-40 shrink-0 overflow-hidden">
          <Image
            src={img}
            alt=""
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

          {/* Level badge */}
          <span
            className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm"
            style={{ background: "rgba(5,9,26,0.75)", color: "#fff", border: "1px solid rgba(255,255,255,0.15)" }}
          >
            {levelLabel(opp.degreeLevel)}
          </span>

          {/* Funding badge */}
          {fundingLabel && (
            <span
              className="absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm"
              style={{ background: fundingBg, color: fundingColor, border: `1px solid ${fundingColor}40` }}
            >
              {fundingLabel}
            </span>
          )}

          {/* Deadline */}
          {days !== null && (
            <span
              className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm"
              style={
                isClosed
                  ? { background: "rgba(30,30,30,0.8)", color: "rgba(255,255,255,0.5)" }
                  : isUrgent
                  ? { background: "rgba(200,16,46,0.9)", color: "#fff" }
                  : { background: "rgba(5,9,26,0.7)", color: "rgba(255,255,255,0.8)" }
              }
            >
              <Clock className="h-3 w-3" />
              {isClosed ? "Closed" : `${days} days left`}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-2.5 p-4">
          {/* School */}
          <p
            className="flex items-center gap-1.5 truncate text-[11px] font-medium"
            style={{ color: "rgba(255,255,255,0.45)" }}
          >
            <Building2 className="h-3 w-3 shrink-0" />
            {schoolName}
          </p>

          {/* Title */}
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-white/90 transition-colors group-hover:text-white">
            {opp.title}
          </h3>

          {/* Facts */}
          <dl className="mt-auto space-y-1.5 pt-1 text-[12px]" style={{ color: "rgba(255,255,255,0.5)" }}>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{city}</span>
            </div>
            {opp.fieldOfStudy && (
              <div className="flex items-center gap-1.5">
                <Languages className="h-3 w-3 shrink-0" />
                <span className="truncate">{opp.fieldOfStudy}</span>
              </div>
            )}
          </dl>

          {/* Footer */}
          <div
            className="mt-1 flex items-center justify-between pt-2.5"
            style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
          >
            <span className="flex flex-wrap gap-1">
              {opp.tuitionCovered && (
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "rgba(56,189,248,0.14)", color: "#38bdf8" }}>
                  Tuition
                </span>
              )}
              {opp.livingAllowance && (
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "rgba(52,211,153,0.14)", color: "#34d399" }}>
                  Stipend
                </span>
              )}
              {opp.flightTicket && (
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "rgba(167,139,250,0.14)", color: "#a78bfa" }}>
                  Flight
                </span>
              )}
            </span>
            <span
              className="flex shrink-0 items-center gap-1 text-[12px] font-semibold transition-all group-hover:gap-1.5"
              style={{ color: "#D4AF37" }}
            >
              View
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  )
}
