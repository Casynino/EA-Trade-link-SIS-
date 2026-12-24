/**
 * Loads the downloaded partner catalogue (schools and open programmes) into
 * the database.
 *
 *   1. python3 -I scripts/catalog/pull_lists.py .catalog     (lists)
 *   2. python3 -I scripts/catalog/pull_details.py .catalog   (full pages, slow)
 *   3. npx tsx scripts/import-catalog.ts                      (this file)
 *
 * Safe to re-run. Every row it writes has an id that starts with "edu-", so
 * the catalogue can always be told apart from what an admin published by hand:
 *   - a school or programme that is new is created;
 *   - one that exists is refreshed (fees, deadline, documents);
 *   - a catalogue programme that is no longer open is hidden, never deleted,
 *     so applications already made against it keep their programme.
 * Rows an admin created (any other id) are never touched.
 *
 * Not imported on purpose: the source's own agent fees (application fee and
 * service fee) and its programme pictures, which carry the source's branding.
 */
import { PrismaClient, Prisma } from "@prisma/client"
import fs from "node:fs"
import path from "node:path"

const db = new PrismaClient()
const DIR = path.resolve(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : ".catalog")
const DRY = process.argv.includes("--dry")
const PREFIX = "edu-"

type Row = Record<string, any>

function readJson(name: string): Row[] {
  return JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8"))
}
function readJsonl(name: string): Map<string, Row> {
  const out = new Map<string, Row>()
  const file = path.join(DIR, name)
  if (!fs.existsSync(file)) return out
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue
    try {
      const r = JSON.parse(line)
      out.set(r._key, r)
    } catch {
      /* a half-written last line while the download is still running */
    }
  }
  return out
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
}
/** File names on the source contain spaces and Chinese characters. */
function cleanUrl(u: unknown): string | null {
  if (typeof u !== "string" || !u.startsWith("http")) return null
  try {
    return encodeURI(decodeURI(u.replace("istudyedu.com//", "istudyedu.com/")))
  } catch {
    return null
  }
}
function text(html: unknown): string {
  if (typeof html !== "string") return ""
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&[a-z]+;/g, " ")
    .replace(/[ \t\u3000]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
/** "University Of Science And Technology" -> "University of Science and Technology" */
function tidyName(name: unknown): string {
  return String(name ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/(?<=\S )(Of|And|For|The|In|At|On)(?= )/g, (w) => w.toLowerCase())
}
function int(v: unknown): number | null {
  const n = parseInt(String(v ?? "").replace(/[^0-9]/g, ""), 10)
  return Number.isFinite(n) && n > 0 ? n : null
}
function money(v: unknown): number | null {
  const s = String(v ?? "").replace(/,/g, "")
  const m = s.match(/-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : null
}
/** "RMB/year" -> "RMB / year" */
function unitWords(u: unknown): string {
  const s = String(u ?? "").replace(/^\s*RMB\s*\/?\s*/i, "").trim()
  return s ? `RMB / ${s}` : "RMB"
}
function parseDeadline(s: unknown): Date | null {
  const m = String(s ?? "").match(/^([A-Za-z]{3}) (\d{1,2}),(\d{4})$/)
  if (!m) return null
  const month = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(m[1].toLowerCase())
  if (month < 0) return null
  // Midday UTC, so the date reads the same in East Africa and in China.
  return new Date(Date.UTC(Number(m[3]), month, Number(m[2]), 12, 0, 0))
}

/** The source words its requirement lines awkwardly; say the same thing plainly. */
function plainRequirements(raw: string): string {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      let m = line.match(/^Age \(years old\):\s*(.+)$/i)
      if (m) return `Age: ${m[1]}`
      m = line.match(/^Whether accept students who have ever been to China:\s*(yes|no)/i)
      if (m) return `Students who have been to China before: ${m[1].toLowerCase() === "yes" ? "accepted" : "not accepted"}`
      m = line.match(/^Whether minors are accepted:\s*(yes|no)/i)
      if (m) return `Applicants under 18: ${m[1].toLowerCase() === "yes" ? "accepted" : "not accepted"}`
      m = line.match(/^Acceptable student's current location:\s*(.+)$/i)
      if (m) return /unlimited/i.test(m[1]) ? "You can apply from any country" : `Where you must be when applying: ${m[1]}`
      return line
    })
    .join("\n")
}

function levelOf(p: Row): string | null {
  const e = String(p.education ?? "").toLowerCase()
  if (e === "master") return "MASTER"
  if (e === "bachelor" || e.startsWith("upgrade from junior college")) return "BACHELOR"
  if (e === "doctoral") return "PHD"
  if (e === "associate") return "DIPLOMA"
  if (e === "non-degree" || e === "short-term training") {
    return p.subject === "Chinese Language" ? "LANGUAGE" : "CERTIFICATE"
  }
  return null // school-age programmes are not something we place
}
const LEVEL_WORDS: Record<string, string> = {
  MASTER: "Masters", BACHELOR: "Bachelor", PHD: "PhD", DIPLOMA: "Diploma",
  LANGUAGE: "Chinese language", CERTIFICATE: "Certificate",
}

function buildProgramme(p: Row, d: Row | undefined, universityId: string | null) {
  const level = levelOf(p)
  if (!level) return null
  const deadline = parseDeadline(p.end_at)
  if (!deadline || deadline.getTime() + 12 * 3600 * 1000 < Date.now()) return null

  const selfFunded = p.scholarship_type === "Self-financed" || p.is_self === 0
  const title = String(p.en_name ?? "").replace(/^[A-Za-z]-(?=\S)/, "").trim()
  const school = tidyName(p.school_name)
  if (!title || !school) return null
  const city = String(p.city ?? "").trim()
  const province = String(p.province ?? "").trim()
  const location = [city, province && province !== city ? province : ""].filter(Boolean).join(", ") || "China"
  const language = String(p.language ?? "").trim().replace(/^chinese$/, "Chinese")
  const intake = [p.arrival_year, p.arrival_season].filter(Boolean).join(" ")
  const duration = d?.education_duration ? String(d.education_duration) : ""

  // Fees the university charges. The source's agent fees are left out.
  const original = money(selfFunded ? p.self_tuition_fee : p.tuition_fee)
  const afterAward = selfFunded ? original : money(p.tuition_last_fee)
  const tuitionUnit = unitWords(selfFunded ? p.self_tuition_fee_unit : p.tuition_fee_unit || p.tuition_last_fee_unit)
  const roomRaw = String((selfFunded ? p.room_fee : p.scholarship_room_fee || p.room_fee) ?? "")
  const room = money(roomRaw)
  const roomUnit = unitWords(roomRaw.replace(/^[\d,.\s]+/, ""))
  const roomBefore = d ? money(d.double_room_fee) : null

  const tuitionFree = !selfFunded && afterAward === 0
  const roomFree = !selfFunded && roomRaw !== "" && room === 0
  const policy = text(d?.scholarship_policy)
  const stipend = policy.match(/(stipend|living allowance|allowance)[^0-9\n]{0,40}([\d,]+)\s*(RMB|CNY|yuan)?\s*(?:\/|per)?\s*(month|year)?/i)
  const hasStipend = Boolean(stipend) || /补贴|奖学金生活费/.test(String(d?.scholarship_memo ?? ""))
  const fundingType = selfFunded ? "SELF_FUNDED" : tuitionFree && roomFree ? "FULLY_COVERED" : "PARTIALLY_COVERED"

  const fmt = (n: number) => n.toLocaleString("en-US")
  const costs: Row[] = []
  if (afterAward !== null && afterAward > 0) {
    costs.push({ id: "tuition", label: selfFunded ? "Tuition" : "Tuition after scholarship", amount: fmt(afterAward), currency: tuitionUnit, mandatory: true, refundable: false })
  }
  if (room !== null && room > 0) {
    costs.push({ id: "room", label: "Accommodation", amount: fmt(room), currency: roomUnit, mandatory: false, refundable: false })
  }
  const benefits: Row[] = selfFunded ? [] : [
    { id: "tuition", category: "education", label: "Tuition", included: tuitionFree || (original !== null && afterAward !== null && afterAward < original),
      details: tuitionFree ? "Free" : original !== null && afterAward !== null && afterAward < original ? `Reduced from ${fmt(original)} to ${fmt(afterAward)} ${tuitionUnit}` : undefined },
    { id: "room", category: "education", label: "Accommodation", included: roomFree,
      details: roomFree ? (roomBefore ? `Free (normally ${fmt(roomBefore)} RMB)` : "Free") : undefined },
  ]
  const stipends: Row[] = stipend && stipend[2]
    ? [{ id: "stipend", label: "Living allowance", amount: `${stipend[2]} RMB`, period: /year/i.test(stipend[4] ?? "") ? "annual" : "monthly" }]
    : []

  const sentences = [
    `${LEVEL_WORDS[level]} programme in ${p.subject || "this field"} at ${school}, ${location}.`,
    language ? `Taught in ${language}.` : "",
    duration ? `Length: ${duration}.` : "",
    intake ? `Starts ${intake}.` : "",
  ].filter(Boolean)

  const requirementLines = [
    plainRequirements(text(d?.specific_requirements)),
    d?.score_requirement && !/score requirements/i.test(text(d?.specific_requirements)) ? `Score requirements: ${text(d.score_requirement)}` : "",
  ].filter(Boolean).join("\n")

  const docs = Array.isArray(d?.requirement)
    ? d!.requirement
        .filter((r: Row) => r?.en_name && !/^others?$/i.test(String(r.en_name).trim()))
        .map((r: Row) => {
          const note = text(r.memo)
          const name = String(r.en_name).trim()
          return { id: `doc-${r.id}`, label: note && note.length <= 90 ? `${name} (${note})` : name, required: true }
        })
    : []

  const tags = [language ? `${language} taught` : "", intake ? `${intake} intake` : "", duration].filter(Boolean)

  return {
    id: PREFIX + p.product_sn,
    type: "SCHOLARSHIP",
    title: title.slice(0, 200),
    organization: school,
    location,
    description: sentences.join(" "),
    requirements: requirementLines || null,
    benefits: policy || null,
    deadline,
    tags: JSON.stringify(tags),
    degreeLevel: level,
    fieldOfStudy: p.subject || null,
    coverageType: selfFunded ? null : fundingType === "FULLY_COVERED" ? "Full" : "Partial",
    tuitionCovered: tuitionFree,
    livingAllowance: hasStipend,
    financialModel: JSON.stringify({ fundingType, benefits, costs, stipends }),
    requiredDocuments: JSON.stringify(docs),
    isActive: true,
    targetAudience: JSON.stringify(["STUDENT"]),
    universityId,
  }
}

async function inChunks<T>(items: T[], size: number, fn: (chunk: T[], index: number) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await fn(items.slice(i, i + size), i)
}

async function main() {
  const schools = readJson("schools.json")
  const programmes = [...readJson("scholarship.json"), ...readJson("selffinanced.json")]
  const schoolDetails = readJsonl("school_details.jsonl")
  const programmeDetails = readJsonl("programme_details.jsonl")
  console.log(`read: ${schools.length} schools (${schoolDetails.size} with full page), ${programmes.length} programmes (${programmeDetails.size} with full page)`)

  // ── Schools ────────────────────────────────────────────────────────────────
  const takenSlugs = new Set(
    (await db.university.findMany({ where: { NOT: { id: { startsWith: PREFIX } } }, select: { slug: true } })).map((u) => u.slug)
  )
  // The source's recorded school live streams, used when a school has no promo video.
  const liveVideo = new Map<string, { video: string; poster: string | null }>()
  for (const v of fs.existsSync(path.join(DIR, "videos.json")) ? readJson("videos.json") : []) {
    const video = cleanUrl(v.video_path)
    if (video && v.school) liveVideo.set(String(v.school).trim().toLowerCase(), { video, poster: cleanUrl(v.video_img) ?? cleanUrl(v.img_path) })
  }
  const universityIdByName = new Map<string, string>()
  const schoolRows = schools
    .filter((s) => s.en_name && s.city)
    .map((s) => {
      const d = s.urlname ? schoolDetails.get(s.urlname) : undefined
      const id = `${PREFIX}u-${s.id}`
      let slug = slugify(s.urlname || s.en_name)
      if (!slug || takenSlugs.has(slug)) slug = `${slug || "school"}-${s.id}`
      takenSlugs.add(slug)
      universityIdByName.set(String(s.en_name).trim().toLowerCase(), id)
      // "Campus Scenery" first; the list's own banner pictures are promo
      // graphics made by the source, so they are not used.
      const albumSets = d?.albums && typeof d.albums === "object" && !Array.isArray(d.albums) ? (d.albums as Record<string, unknown[]>) : {}
      const albums = Object.entries(albumSets)
        .sort(([a], [b]) => Number(/scenery|campus/i.test(b)) - Number(/scenery|campus/i.test(a)))
        .flatMap(([, list]) => (Array.isArray(list) ? list : []))
      const about = [text(d?.en_profile), text(d?.advantage)].filter(Boolean).join("\n\n")
      return {
        id,
        slug,
        name: tidyName(s.en_name),
        country: "China",
        city: String(s.city).trim(),
        province: s.province ? String(s.province).trim() : null,
        about: about || null,
        logoUrl: cleanUrl(s.logo),
        coverUrl: cleanUrl(albums[0]),
        videoUrl: cleanUrl(d?.video?.[0]?.video) ?? liveVideo.get(String(s.en_name).trim().toLowerCase())?.video ?? null,
        videoPosterUrl: cleanUrl(d?.video?.[0]?.img) ?? liveVideo.get(String(s.en_name).trim().toLowerCase())?.poster ?? null,
        gallery: JSON.stringify(albums.map(cleanUrl).filter(Boolean).slice(0, 12)),
        foundedYear: d ? int(d.built_at) : null,
        ranking: d ? int(d.shanghai_ranks) : null,
        studentCount: d ? int(d.student_amount) : null,
        isActive: true,
      }
    })

  // ── Programmes ─────────────────────────────────────────────────────────────
  const programmeRows = programmes
    .map((p) => buildProgramme(p, programmeDetails.get(p.product_sn), universityIdByName.get(String(p.school_name ?? "").trim().toLowerCase()) ?? null))
    .filter((r): r is NonNullable<typeof r> => r !== null)

  const byLevel: Record<string, number> = {}
  for (const r of programmeRows) byLevel[r.degreeLevel] = (byLevel[r.degreeLevel] ?? 0) + 1
  const funded = programmeRows.filter((r) => r.coverageType).length
  console.log(`to write: ${schoolRows.length} schools, ${programmeRows.length} open programmes`, byLevel, `| with scholarship: ${funded}`)
  if (DRY) {
    console.log("sample programme:", JSON.stringify(programmeRows.find((r) => r.benefits) ?? programmeRows[0], null, 1))
    console.log("sample school:", JSON.stringify(schoolRows.find((r) => r.about) ?? schoolRows[0], null, 1).slice(0, 900))
    return
  }

  const haveSchools = new Set((await db.university.findMany({ where: { id: { startsWith: PREFIX } }, select: { id: true } })).map((u) => u.id))
  const newSchools = schoolRows.filter((r) => !haveSchools.has(r.id))
  await inChunks(newSchools, 500, async (chunk) => { await db.university.createMany({ data: chunk, skipDuplicates: true }) })
  const oldSchools = schoolRows.filter((r) => haveSchools.has(r.id))
  await inChunks(oldSchools, 10, async (chunk) => {
    // slug is left alone on refresh so links people already shared keep working
    await Promise.all(chunk.map(({ id, slug: _slug, ...data }) => db.university.update({ where: { id }, data })))
  })
  console.log(`schools: ${newSchools.length} added, ${oldSchools.length} refreshed`)

  const have = new Set((await db.opportunity.findMany({ where: { id: { startsWith: PREFIX } }, select: { id: true } })).map((o) => o.id))
  const fresh = programmeRows.filter((r) => !have.has(r.id))
  await inChunks(fresh, 500, async (chunk, i) => {
    await db.opportunity.createMany({ data: chunk as Prisma.OpportunityCreateManyInput[], skipDuplicates: true })
    if (i % 2000 === 0) console.log(`  programmes added: ${Math.min(i + 500, fresh.length)} / ${fresh.length}`)
  })
  const existing = programmeRows.filter((r) => have.has(r.id))
  await inChunks(existing, 10, async (chunk, i) => {
    await Promise.all(chunk.map(({ id, ...data }) => db.opportunity.update({ where: { id }, data })))
    if (i % 2000 === 0 && i > 0) console.log(`  programmes refreshed: ${i} / ${existing.length}`)
  })
  // Closed at the source: hide, never delete.
  const openIds = new Set(programmeRows.map((r) => r.id))
  const closed = [...have].filter((id) => !openIds.has(id))
  await inChunks(closed, 500, async (chunk) => {
    await db.opportunity.updateMany({ where: { id: { in: chunk }, isActive: true }, data: { isActive: false } })
  })
  console.log(`programmes: ${fresh.length} added, ${existing.length} refreshed, ${closed.length} hidden (closed)`)
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1 })
  .finally(() => db.$disconnect())
