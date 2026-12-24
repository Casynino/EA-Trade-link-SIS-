import type { Prisma } from "@prisma/client"
import { unstable_cache } from "next/cache"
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

// ── The order programmes are listed in ───────────────────────────────────────
// Nino, 2026-12-24: a list must not read "Accounting, Accounting, Accounting".
// Our own featured programmes still come first, then full scholarships (those
// with a living allowance ahead), then partial, then self-funded. Inside each
// of those the courses are dealt out like cards: every course name is spread
// evenly down the list, so a page shows many different courses and schools,
// and the courses most schools offer come up most often. The order only
// changes when the catalogue does.

function hash01(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967296
}

const loadOrder = unstable_cache(
  async (): Promise<string[]> => {
    const rows = await db.opportunity.findMany({
      where: { type: STUDY_TYPE, isActive: true },
      select: { id: true, title: true, isFeatured: true, coverageType: true, livingAllowance: true },
    })
    const tiers = new Map<string, Map<string, string[]>>()
    for (const r of rows) {
      // "0" sorts before "1": featured, then Full < Partial < none, then with allowance
      const tier = `${r.isFeatured ? 0 : 1}|${r.coverageType ?? "~"}|${r.livingAllowance ? 0 : 1}`
      const name = r.title.trim().toLowerCase()
      const byName = tiers.get(tier) ?? tiers.set(tier, new Map()).get(tier)!
      const ids = byName.get(name) ?? byName.set(name, []).get(name)!
      ids.push(r.id)
    }
    const out: string[] = []
    for (const tier of Array.from(tiers.keys()).sort()) {
      const placed: { id: string; at: number }[] = []
      for (const [name, ids] of Array.from(tiers.get(tier)!)) {
        const start = hash01(name)
        ids
          .sort((a, b) => hash01(a) - hash01(b) || (a < b ? -1 : 1))
          .forEach((id, i) => placed.push({ id, at: (i + start) / ids.length }))
      }
      placed.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1))
      for (const p of placed) out.push(p.id)
    }
    return out
  },
  ["programme-order-v1"],
  { revalidate: 300 }
)

/** Sorts ids into the listing order. A programme added since the order was worked out goes first. */
async function inListOrder(ids: string[]): Promise<string[]> {
  const order = await loadOrder()
  const at = new Map(order.map((id, i) => [id, i]))
  return ids.sort((a, b) => (at.get(a) ?? -1) - (at.get(b) ?? -1) || (a < b ? -1 : 1))
}

async function orderedIds(where: Where): Promise<string[]> {
  const found = await db.opportunity.findMany({ where, select: { id: true } })
  return inListOrder(found.map((r) => r.id))
}

// `key` is the filter written out as text: it is what tells one kept list from another.
const keptIds = unstable_cache((key: string, where: Where) => orderedIds(where), ["programme-list-v1"], {
  revalidate: 300,
})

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

  const include = { university: { select: UNIVERSITY_SELECT } } as const

  // One school's own list stays A to Z: there each course is there once and a
  // student scans it by name. Every other list is dealt out (see above).
  const page$ = filters.university
    ? Promise.all([
        db.opportunity.findMany({
          where,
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
          include,
        }),
        db.opportunity.count({ where }),
      ])
    : (async () => {
        // The ordered list of one view (a level, a funding, a city...) is kept for five minutes:
        // working it out reads every matching programme, and a level holds thousands. A search
        // is worked out fresh, since no two are alike. A programme switched off in those five
        // minutes still drops out at once, because the page itself is read fresh below.
        const ordered = q ? await orderedIds(where) : await keptIds(JSON.stringify(where), where)
        const ids = ordered.slice((page - 1) * take, page * take)
        const rows = await db.opportunity.findMany({ where: { id: { in: ids }, isActive: true }, include })
        const byId = new Map(rows.map((r) => [r.id, r]))
        const inOrder = ids.map((id) => byId.get(id)).filter((r): r is (typeof rows)[number] => Boolean(r))
        return [inOrder, ordered.length] as const
      })()

  const [[programs, total], totalForLevel, schoolCities, looseCities, fieldRows] = await Promise.all([
    page$,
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
