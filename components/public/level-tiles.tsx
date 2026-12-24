import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { STUDY_LEVELS } from "@/lib/study-levels"

/**
 * The main way into study: pick a level, see the programmes. Plain rows of
 * words with a hairline between them — no tiles, no icons.
 */
export function LevelList({ counts }: { counts: Record<string, number> }) {
  return (
    <ul className="grid md:grid-cols-2 md:gap-x-12">
      {STUDY_LEVELS.map((l) => {
        const count = counts[l.value] ?? 0
        return (
          <li key={l.slug} className="site-rule">
            <Link href={`/programs/${l.slug}`} className="group flex min-h-[68px] items-center justify-between gap-4 py-3">
              <span>
                <span className="block text-[18px] font-semibold transition-colors group-hover:text-[color:var(--gold)]">
                  {l.label}
                </span>
                <span className="site-faint block text-[13px]">{l.duration}</span>
              </span>
              <span className="site-dim flex shrink-0 items-center gap-2.5 text-[13.5px]">
                {count > 0 ? `${count} open` : "On request"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
