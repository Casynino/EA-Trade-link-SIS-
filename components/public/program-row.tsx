import Link from "next/link"
import { levelLabel } from "@/lib/study-levels"
import { parseFinancialModel } from "@/lib/financial-model"
import { fundingWords, type ProgramCardProps } from "@/components/public/program-card"

type RowOpp = ProgramCardProps["opp"] & { tags?: string | null }

function firstTag(tags?: string | null): string | null {
  if (!tags) return null
  try {
    const list = JSON.parse(tags)
    const t = Array.isArray(list) ? list.find((x) => typeof x === "string" && / taught$/i.test(x)) : null
    return t ? String(t).replace(/ taught$/i, "") : null
  } catch {
    return null
  }
}

function tuitionWords(opp: RowOpp): string | null {
  const tuition = parseFinancialModel(opp.financialModel)?.costs.find((c) => c.id === "tuition")
  return tuition?.amount ? `${tuition.amount} ${tuition.currency}` : null
}

function closingWords(deadline?: Date | null): string | null {
  if (!deadline) return null
  const d = new Date(deadline)
  if (d.getTime() < Date.now()) return "Closed"
  return `Closes ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
}

/**
 * A programme as one compact line in a long list: the school's mark, the
 * course, where it is, and what it costs. Used wherever there can be hundreds
 * of programmes; the photo card is kept for short hand-picked rails.
 */
export function ProgramRow({ opp, showLevel = true }: { opp: RowOpp; showLevel?: boolean }) {
  const school = opp.university?.name ?? opp.organization
  const place = opp.university ? `${opp.university.city}, ${opp.university.country}` : opp.location
  const funding = fundingWords(opp)
  // The school's logo, never the programme's poster: every row looks the same (Nino, 2026-12-24)
  const mark = opp.university?.logoUrl
  const bits = [
    showLevel ? levelLabel(opp.degreeLevel) : null,
    firstTag(opp.tags),
    funding === "Full scholarship" ? null : tuitionWords(opp),
    closingWords(opp.deadline),
  ].filter(Boolean)

  return (
    <li className="site-rule">
      <Link href={`/opportunities/${opp.id}`} className="group flex gap-3.5 py-4">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-[15px] font-semibold"
          style={mark ? { background: "#fff" } : { background: "var(--panel)", border: "1px solid var(--line)", color: "var(--dim)" }}
          aria-hidden
        >
          {mark ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mark}
              alt=""
              loading="lazy"
              className="h-full w-full object-contain p-1"
            />
          ) : (
            school.slice(0, 1)
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[15.5px] font-semibold leading-snug transition-colors group-hover:text-[color:var(--gold)]">
            {opp.title}
          </span>
          <span className="site-dim mt-0.5 line-clamp-1 block text-[13.5px]">
            {school} · {place}
          </span>
          <span className="mt-1 block text-[13px] leading-relaxed">
            <span className={funding ? "site-gold font-medium" : "site-dim"}>{funding ?? "Self-funded"}</span>
            {bits.map((b) => (
              <span key={b} className="site-faint"> · {b}</span>
            ))}
          </span>
        </span>
      </Link>
    </li>
  )
}

/** The list the rows sit in: one column on a phone, two on a wide screen. */
export function ProgramList({ children }: { children: React.ReactNode }) {
  return <ul className="grid gap-x-12 lg:grid-cols-2">{children}</ul>
}
