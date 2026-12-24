import { db } from "@/lib/db"
import { parseFinancialModel } from "@/lib/financial-model"

/**
 * A study programme is an Opportunity of type SCHOLARSHIP that carries a
 * degreeLevel. Funding (scholarship vs self-funded) is decided by the
 * financial model, not by the type, so both live in the same list.
 */
export const STUDY_TYPE = "SCHOLARSHIP"

export type ProgramFilters = {
  level?: string   // Opportunity.degreeLevel
  q?: string
  field?: string
  city?: string
  funding?: "full" | "partial" | "selffund" | string
  scholarshipOnly?: boolean
}

export type ProgramRow = Awaited<ReturnType<typeof fetchPrograms>>["programs"][number]

function fundingBucket(opp: {
  financialModel: string | null
  tuitionCovered: boolean
  livingAllowance: boolean
  coverageType: string | null
}): "full" | "partial" | "selffund" {
  const fm = parseFinancialModel(opp.financialModel)
  if (fm?.fundingType === "FULLY_COVERED") return "full"
  if (fm?.fundingType === "PARTIALLY_COVERED") return "partial"
  if (fm?.fundingType === "SELF_FUNDED") return "selffund"

  // Legacy records written before the financial model existed.
  if (opp.tuitionCovered && opp.livingAllowance) return "full"
  if (opp.coverageType === "Full") return "full"
  if (opp.tuitionCovered || opp.coverageType === "Partial") return "partial"
  return "selffund"
}

/**
 * Loads the programmes for a listing page and the filter options that actually
 * apply to them. Filtering happens in memory because the funding bucket lives
 * inside a JSON column; programme volumes are small enough that this is both
 * simpler and more reliable than querying the JSON.
 */
export async function fetchPrograms(filters: ProgramFilters) {
  const all = await db.opportunity.findMany({
    where: {
      type: STUDY_TYPE,
      isActive: true,
      ...(filters.level ? { degreeLevel: filters.level } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { deadline: "asc" }, { createdAt: "desc" }],
    include: {
      university: {
        select: { slug: true, name: true, city: true, country: true, logoUrl: true },
      },
    },
  })

  // Filter options come from the whole level, not from the filtered subset, so
  // the controls do not disappear as the student narrows down.
  const cities = Array.from(
    new Set(all.map((o) => o.university?.city || o.location).filter(Boolean))
  ).sort()
  const fields = Array.from(
    new Set(all.map((o) => o.fieldOfStudy).filter((f): f is string => Boolean(f)))
  ).sort()

  let programs = all

  if (filters.scholarshipOnly) {
    programs = programs.filter((o) => fundingBucket(o) !== "selffund")
  }
  if (filters.funding) {
    programs = programs.filter((o) => fundingBucket(o) === filters.funding)
  }
  if (filters.city) {
    programs = programs.filter(
      (o) => (o.university?.city || o.location) === filters.city
    )
  }
  if (filters.field) {
    programs = programs.filter((o) => o.fieldOfStudy === filters.field)
  }
  if (filters.q?.trim()) {
    const q = filters.q.trim().toLowerCase()
    programs = programs.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.organization.toLowerCase().includes(q) ||
        (o.university?.name ?? "").toLowerCase().includes(q) ||
        (o.fieldOfStudy ?? "").toLowerCase().includes(q) ||
        o.location.toLowerCase().includes(q)
    )
  }

  return { programs, cities, fields, totalForLevel: all.length }
}

/** Counts per degree level, for the level chooser tiles. */
export async function countByLevel(): Promise<Record<string, number>> {
  const rows = await db.opportunity.groupBy({
    by: ["degreeLevel"],
    where: { type: STUDY_TYPE, isActive: true },
    _count: true,
  })
  return Object.fromEntries(
    rows.filter((r) => r.degreeLevel).map((r) => [r.degreeLevel as string, r._count])
  )
}
