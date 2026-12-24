import type { Prisma } from "@prisma/client"
import { db } from "@/lib/db"

/**
 * A study programme is an Opportunity of type SCHOLARSHIP that carries a
 * degreeLevel. Funding (scholarship vs self-funded) is decided by the
 * financial model, not by the type, so both live in the same list.
 */
export const STUDY_TYPE = "SCHOLARSHIP"

/** Programmes loaded from the partner catalogue carry this id prefix. */
export const CATALOGUE_PREFIX = "edu-"

export const PAGE_SIZE = 24

export type ProgramFilters = {
  level?: string   // Opportunity.degreeLevel
  q?: string
  field?: string
  city?: string
  funding?: "full" | "partial" | "selffund" | string
  scholarshipOnly?: boolean
  university?: string // University.slug
  page?: number
  take?: number
}

export type ProgramRow = Awaited<ReturnType<typeof fetchPrograms>>["programs"][number]

type Where = Prisma.OpportunityWhereInput

// The funding bucket lives in the financialModel text. New records name it
// there; records written before the financial model existed fall back to the
// old tuition / allowance columns. These mirror that rule in the database so
// the list can be filtered and paged without loading every programme.
const names = (value: string): Where => ({ financialModel: { contains: `"${value}"` } })
const LEGACY: Where = {
  NOT: [names("FULLY_COVERED"), names("PARTIALLY_COVERED"), names("SELF_FUNDED")],
}
const LEGACY_FULL: Where = {
  OR: [{ tuitionCovered: true, livingAllowance: true }, { coverageType: "Full" }],
}
const FULL: Where = { OR: [names("FULLY_COVERED"), { AND: [LEGACY, LEGACY_FULL] }] }
const PARTIAL: Where = {
  OR: [
    names("PARTIALLY_COVERED"),
    {
      AND: [
        LEGACY,
        { NOT: LEGACY_FULL },
        { OR: [{ tuitionCovered: true }, { coverageType: "Partial" }] },
      ],
    },
  ],
}
const FUNDING: Record<string, Where> = {
  full: FULL,
  partial: PARTIAL,
  selffund: { NOT: [FULL, PARTIAL] },
}

const UNIVERSITY_SELECT = {
  slug: true, name: true, city: true, country: true, logoUrl: true, coverUrl: true,
} as const

/**
 * Loads one page of programmes and the filter options that apply to the level
 * being browsed. Filtering, counting and paging all happen in the database.
 */
export async function fetchPrograms(filters: ProgramFilters) {
  const take = filters.take ?? PAGE_SIZE
  const page = Math.max(1, Math.floor(filters.page ?? 1) || 1)

  // The level (and school) being browsed. Filter options come from this whole
  // set, not from the filtered subset, so the controls do not disappear as
  // the student narrows down.
  const base: Where = {
    type: STUDY_TYPE,
    isActive: true,
    ...(filters.level ? { degreeLevel: filters.level } : {}),
    ...(filters.university ? { university: { slug: filters.university } } : {}),
    ...(filters.scholarshipOnly ? { OR: [FULL, PARTIAL] } : {}),
  }

  const and: Where[] = []
  if (filters.funding && FUNDING[filters.funding]) and.push(FUNDING[filters.funding])
  if (filters.city) {
    and.push({ OR: [{ university: { city: filters.city } }, { universityId: null, location: filters.city }] })
  }
  if (filters.field) and.push({ fieldOfStudy: filters.field })
  const q = filters.q?.trim()
  if (q) {
    and.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { organization: { contains: q, mode: "insensitive" } },
        { fieldOfStudy: { contains: q, mode: "insensitive" } },
        { location: { contains: q, mode: "insensitive" } },
      ],
    })
  }
  const where: Where = and.length ? { AND: [base, ...and] } : base

  const [programs, total, totalForLevel, schoolCities, looseCities, fieldRows] = await Promise.all([
    db.opportunity.findMany({
      where,
      // Our own featured programmes first, then full scholarships (those
      // with a living allowance ahead), then partial, then self-funded.
      // Inside each the courses run A to Z, which also mixes the schools
      // instead of showing one school's whole list first.
      orderBy: [
        { isFeatured: "desc" },
        { coverageType: { sort: "asc", nulls: "last" } },
        { livingAllowance: "desc" },
        { title: "asc" },
        { deadline: { sort: "asc", nulls: "last" } },
        { id: "asc" },
      ],
      skip: (page - 1) * take,
      take,
      include: { university: { select: UNIVERSITY_SELECT } },
    }),
    db.opportunity.count({ where }),
    and.length ? db.opportunity.count({ where: base }) : Promise.resolve(-1),
    db.university.findMany({
      where: { opportunities: { some: base } },
      select: { city: true },
      distinct: ["city"],
    }),
    db.opportunity.findMany({
      where: { AND: [base, { universityId: null }] },
      select: { location: true },
      distinct: ["location"],
      take: 200,
    }),
    db.opportunity.groupBy({ by: ["fieldOfStudy"], where: base }),
  ])

  const cities = Array.from(
    new Set([...schoolCities.map((c) => c.city), ...looseCities.map((c) => c.location)].filter(Boolean))
  ).sort()
  const fields = fieldRows
    .map((f) => f.fieldOfStudy)
    .filter((f): f is string => Boolean(f))
    .sort()

  return {
    programs,
    total,
    totalForLevel: totalForLevel === -1 ? total : totalForLevel,
    cities,
    fields,
    page,
    pages: Math.max(1, Math.ceil(total / take)),
  }
}

/** Counts per degree level, for the level chooser. */
export async function countByLevel(where: Where = {}): Promise<Record<string, number>> {
  const rows = await db.opportunity.groupBy({
    by: ["degreeLevel"],
    where: { AND: [{ type: STUDY_TYPE, isActive: true }, where] },
    _count: true,
  })
  return Object.fromEntries(
    rows.filter((r) => r.degreeLevel).map((r) => [r.degreeLevel as string, r._count])
  )
}
