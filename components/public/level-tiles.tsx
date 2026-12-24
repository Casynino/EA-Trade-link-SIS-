import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { STUDY_LEVELS } from "@/lib/study-levels"

/**
 * The main way into the site: pick a level, see the programmes. Deliberately
 * text-led with a small meaningful icon rather than a big icon tile.
 */
export function LevelTiles({
  counts,
  activeSlug,
}: {
  counts: Record<string, number>
  activeSlug?: string
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {STUDY_LEVELS.map((l) => {
        const Icon = l.icon
        const count = counts[l.value] ?? 0
        const active = activeSlug === l.slug
        return (
          <Link
            key={l.slug}
            href={`/programs/${l.slug}`}
            className="group flex items-start gap-3.5 rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5"
            style={{
              background: active ? "rgba(212,175,55,0.1)" : "rgba(255,255,255,0.05)",
              border: `1px solid ${active ? "rgba(212,175,55,0.35)" : "rgba(255,255,255,0.09)"}`,
            }}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "#D4AF37" }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[15px] font-bold text-white">{l.label}</h3>
                <span className="shrink-0 text-[11px] font-semibold" style={{ color: "rgba(255,255,255,0.4)" }}>
                  {count} {count === 1 ? "programme" : "programmes"}
                </span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
                {l.blurb}
              </p>
              <span
                className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-semibold transition-all group-hover:gap-1.5"
                style={{ color: "#D4AF37" }}
              >
                Browse {l.short.toLowerCase()}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
