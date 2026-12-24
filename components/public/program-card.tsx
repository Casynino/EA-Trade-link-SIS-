import Link from "next/link"
import Image from "next/image"
import { levelLabel } from "@/lib/study-levels"
import { parseFinancialModel } from "@/lib/financial-model"

// ── The picture on a programme card ──────────────────────────────────────────
// Nino, 2026-12-24: the picture shows what the course is about ("Vehicle Engineering, how come
// there is no picture of a vehicle"), no two cards in a list share one ("why use the same pic"),
// and it is never the programme's poster nor the school's catalogue photo, which is often a
// dormitory room ("you can't use a cabinet as a picture there"). Every picture below was looked
// at before it was listed. The first subject whose words appear in the course name wins; a course
// that fits none gets a general one: African students, campuses, libraries, lecture halls.
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&auto=format&fit=crop&q=80`

const SUBJECTS: [RegExp, string[]][] = [
  [/\blaw|legal|jurisprud/i, ["1589829545856-d10d557cf95f", "1589391886645-d51941baf7fb", "1505664194779-8beaceb93744"]], // law
  [/\bsport|physical education|athlet/i, ["1461896836934-ffe607ba8211"]], // sport
  [/vehicle|automo/i, ["1565043666747-69f6646db940", "1503376780353-7e6692767b70", "1492144534655-ae79c964c9d7", "1486262715619-67b85e0b08d3"]], // vehicle
  [/aero|aviation|aircraft|flight|astronaut/i, ["1464037866556-6812c9d1c72e", "1540962351504-03099e0a754b", "1436491865332-7a61a109cc05"]], // flight
  [/medic|clinic|nurs|surg|\bdent|stomatolog|pharm|health|anesthes|pediatr|oncolog|acupunct|rehabilit|therap|general practice|ophthalm|radiolog|epidemi|obstetr|gynec|psychiatr|neurolog|cardio|orthop|dermat|midwif/i, ["1631217868264-e5b90bb7e133", "1532938911079-1b06ac7ceec7", "1576091160550-2173dba999ef", "1579684385127-1ef15d508118", "1584982751601-97dcc096659c", "1551076805-e1869033e561"]], // medicine
  [/agri|agro|forest|crop|horticult|soil|animal|food|aquacult|fisher|grass|botan|vegetable|plant (prot|path|nutr|sci|breed)/i, ["1625246333195-78d9c38ad449", "1500382017468-9049fed747ef", "1441974231531-c6227db76b6e", "1464226184884-fa280b87c399"]], // farming
  [/chinese|mandarin|hsk/i, ["1547981609-4b6bfe67ca0b", "1508804185872-d7badad00f7d", "1474181487882-5abf3f0ba6c2"]], // china
  [/politic|sociolog|international relation|public admin|philosoph|histor|marx|psycholog|educat|teach|pedagog|social work/i, []], // society
  [/mechan|mechatron|manufactur|machin|industrial eng|material process|metallurg|weld|robot/i, ["1537462715879-360eeb61a0ad", "1581091226825-a6a2a5aee158", "1504917595217-d4dc5ebe6122", "1487754180451-c456f719a1fc"]], // machines
  [/civil|architect|construct|structur|bridge|urban|survey|geotech|hydraul|road|railway|tunnel/i, ["1541888946425-d81bb19240f5", "1503387762-592deb58ef4e", "1504307651254-35680f356dfd", "1487958449943-2429e8be8625"]], // building
  [/circuit|microelectr|semiconduct/i, ["1517077304055-6e89abbf09b0", "1518770660439-4636190af475"]], // chips
  [/music|dance|piano|vocal/i, ["1511379938547-c1f69419868d"]], // music
  [/textile|cloth|garment|fashion/i, ["1558769132-cb1aea458c5e"]], // textile
  [/\barts?\b|design|paint|calligraph|animation|sculpt|film|televis|theat|drama|photograph/i, ["1513364776144-60967b0f800f", "1561070791-2526d30994b5", "1460661419201-fd4cecdf8a8b"]], // art
  [/journal|\bmedia\b|broadcast|advertis/i, ["1495020689067-958852a7765e"]], // press
  [/computer|software|\bdata|artificial|intelligen|cyber|network|information|internet|digital/i, ["1517694712202-14dd9538aa97", "1498050108023-c5249f4df085", "1461749280684-dccba630e2f6", "1555066931-4365d14bab8c"]], // computing
  [/\bship|naval|nautic|marine|ocean|maritime|navigation|logistic|transport|traffic|supply chain/i, ["1578575437130-527eed3abbec", "1494412574643-ff11b0a5c1c3", "1565793298595-6a879b1d9492"]], // shipping
  [/environment|ecolog|climate|atmospher|meteorolog/i, ["1441974231531-c6227db76b6e", "1509391366360-2e959784a276"]], // nature
  [/electr|power|energy|communicat|telecom|optic|photon|instrument|control|automation/i, ["1517077304055-6e89abbf09b0", "1473341304170-971dccb5ac1e", "1518770660439-4636190af475", "1509391366360-2e959784a276", "1581092918056-0c4c3acd3789"]], // electric
  [/math|statistic/i, ["1635070041078-e363dbe005cb", "1509228468518-180dd4864904"]], // maths
  [/touris|hotel|hospitality/i, ["1488646953014-85cb44e25828"]], // travel
  [/business|\bmba|manage|administration|econom|financ|account|trade|market|commerce|audit|bank|invest/i, ["1454165804606-c3d57bc86b40", "1460925895917-afdab827c52f", "1554224155-6726b3ff858f", "1611974789855-9c2a0a7236a3", "1556761175-5973dc0f32e7"]], // business
  [/language|literature|linguist|translat|culture/i, ["1455390582262-044cdead277a", "1456513080510-7bf3a84b82f8"]], // language
  [/chem|bio|physic|material|science|genetic|microb|molecul/i, ["1554475901-4538ddfbccc2", "1582719471384-894fbb16e074", "1576086213369-97a306d36557", "1532094349884-543bc11b234d"]], // science
]

const GENERAL = [
  "1531482615713-2afd69097998",
  "1568792923760-d70635a89fdc",
  "1524995997946-a1c2e315a42f",
  "1562774053-701939374585",
  "1541339907198-e08756dedf3f",
  "1607237138185-eedd9c632b0b",
  "1481627834876-b7833e8f5570",
  "1606761568499-6d2451b23c66",
  "1522202176988-66273c2fd55f",
  "1564981797816-1043664bf78d",
  "1592280771190-3e2e4d571952",
  "1627556704302-624286467c65",
  "1523240795612-9a054b0db644",
  "1541829070764-84a7d30dd3f3",
  "1498243691581-b145c3f54a5a",
  "1524178232363-1fb2b075b655",
  "1517486808906-6ca8b3f04846",
]

function subjectPictures(title: string): string[] {
  return SUBJECTS.find(([words]) => words.test(title))?.[1] ?? []
}

/** One picture per programme of a list: about its subject, and none used twice while any is left. */
export function programPictures(list: { title: string }[]): string[] {
  const used = new Set<string>()
  return list.map((opp) => {
    const id =
      subjectPictures(opp.title).find((p) => !used.has(p)) ??
      GENERAL.find((p) => !used.has(p)) ??
      GENERAL[used.size % GENERAL.length]
    used.add(id)
    return photo(id)
  })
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
  const img = picture ?? programPictures([opp])[0]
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
