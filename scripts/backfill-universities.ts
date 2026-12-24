/**
 * One-off backfill: turn the distinct `organization` values already on study
 * opportunities into University rows, and link each opportunity to its school.
 *
 * Safe to re-run — it only creates universities that do not exist yet and only
 * links opportunities that have no university set. It never edits or deletes
 * an existing university, and never touches `organization` itself.
 *
 * Run with:  npx tsx scripts/backfill-universities.ts
 */
import { PrismaClient } from "@prisma/client"

const db = new PrismaClient()

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
}

/** "Beijing, China" -> { city: "Beijing", province: null } */
function parseLocation(location: string): { city: string; province: string | null } {
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && p.toLowerCase() !== "china")
  if (parts.length === 0) return { city: "China", province: null }
  return { city: parts[0], province: parts[1] ?? null }
}

async function main() {
  const opportunities = await db.opportunity.findMany({
    where: { type: "SCHOLARSHIP" },
    select: { id: true, organization: true, location: true, universityId: true },
  })

  if (opportunities.length === 0) {
    console.log("No study opportunities found — nothing to backfill.")
    return
  }

  // Group by organization name so every school is created exactly once.
  const groups = new Map<string, typeof opportunities>()
  for (const o of opportunities) {
    const name = o.organization?.trim()
    if (!name) continue
    const list = groups.get(name) ?? []
    list.push(o)
    groups.set(name, list)
  }

  let created = 0
  let linked = 0
  let reused = 0

  for (const [name, opps] of groups) {
    const slug = slugify(name)
    if (!slug) continue

    let uni = await db.university.findFirst({ where: { OR: [{ slug }, { name }] } })

    if (!uni) {
      const { city, province } = parseLocation(opps[0].location ?? "China")
      uni = await db.university.create({
        data: { slug, name, city, province },
      })
      created++
      console.log(`  + created  ${name}  (${city})`)
    } else {
      reused++
    }

    // Only fill in a missing link; never overwrite one an admin has set.
    const toLink = opps.filter((o) => !o.universityId).map((o) => o.id)
    if (toLink.length > 0) {
      const res = await db.opportunity.updateMany({
        where: { id: { in: toLink } },
        data: { universityId: uni.id },
      })
      linked += res.count
    }
  }

  console.log(
    `\nDone. ${created} universities created, ${reused} already existed, ${linked} programmes linked.`
  )
}

main()
  .catch((e) => {
    console.error("Backfill failed:", e)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
