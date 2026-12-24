"use client"

import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useState, useEffect, useTransition } from "react"
import { Search, X, Loader2 } from "lucide-react"

interface Props {
  /** Distinct cities present in the current result set. */
  cities: string[]
  /** Distinct fields of study present in the current result set. */
  fields: string[]
}

const FUNDING_OPTIONS = [
  { value: "",          label: "Any funding" },
  { value: "full",      label: "Fully covered" },
  { value: "partial",   label: "Partly covered" },
  { value: "selffund",  label: "Self-funded" },
]

/**
 * Drives the programme list through the URL, so every filtered view is a real
 * link a student can bookmark or share.
 */
export function ProgramFilterBar({ cities, fields }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [q, setQ] = useState(params.get("q") ?? "")
  const activeField = params.get("field") ?? ""
  const activeCity = params.get("city") ?? ""
  const activeFunding = params.get("funding") ?? ""
  const hasFilters = Boolean(q || activeField || activeCity || activeFunding)

  // Keep the box in step when the user navigates back/forward.
  useEffect(() => {
    setQ(params.get("q") ?? "")
  }, [params])

  function apply(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v)
      else sp.delete(k)
    }
    startTransition(() => {
      router.push(`${pathname}${sp.toString() ? `?${sp}` : ""}`, { scroll: false })
    })
  }

  const selectStyle = {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.12)",
    color: "white",
  } as const

  return (
    <div className="space-y-4">
      {/* Search + selects */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            apply({ q })
          }}
        >
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: "rgba(255,255,255,0.35)" }}
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a programme, course or university…"
            aria-label="Search programmes"
            className="w-full rounded-xl py-2.5 pl-10 pr-10 text-sm outline-none transition-colors placeholder:text-white/30 focus:border-white/25"
            style={selectStyle}
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("")
                apply({ q: "" })
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/70"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        <select
          value={activeCity}
          onChange={(e) => apply({ city: e.target.value })}
          aria-label="Filter by city"
          className="rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-white/25 sm:w-44"
          style={selectStyle}
        >
          <option value="">Any city</option>
          {cities.map((c) => (
            <option key={c} value={c} style={{ background: "#0a1026" }}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={activeFunding}
          onChange={(e) => apply({ funding: e.target.value })}
          aria-label="Filter by funding"
          className="rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-white/25 sm:w-44"
          style={selectStyle}
        >
          {FUNDING_OPTIONS.map((f) => (
            <option key={f.value} value={f.value} style={{ background: "#0a1026" }}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* Field chips */}
      {fields.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => apply({ field: "" })}
            className="rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors"
            style={
              !activeField
                ? { background: "#D4AF37", color: "#05091a" }
                : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)" }
            }
          >
            All subjects
          </button>
          {fields.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => apply({ field: activeField === f ? "" : f })}
              className="rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors"
              style={
                activeField === f
                  ? { background: "#D4AF37", color: "#05091a" }
                  : { background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)" }
              }
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {/* Status row */}
      <div className="flex min-h-[20px] items-center gap-3 text-[12px]" style={{ color: "rgba(255,255,255,0.4)" }}>
        {isPending && (
          <span className="flex items-center gap-1.5">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Updating…
          </span>
        )}
        {hasFilters && !isPending && (
          <button
            type="button"
            onClick={() => {
              setQ("")
              apply({ q: "", field: "", city: "", funding: "" })
            }}
            className="flex items-center gap-1 font-medium transition-colors hover:text-white/70"
            style={{ color: "#D4AF37" }}
          >
            <X className="h-3.5 w-3.5" />
            Clear all filters
          </button>
        )}
      </div>
    </div>
  )
}
