"use client"

import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useState, useEffect, useTransition } from "react"

interface Props {
  cities: string[]
  fields: string[]
}

const FUNDING_OPTIONS = [
  { value: "", label: "Any funding" },
  { value: "full", label: "Full scholarship" },
  { value: "partial", label: "Partial scholarship" },
  { value: "selffund", label: "Self-funded" },
]

/**
 * Drives the programme list through the address, so every filtered view is a
 * real link a student can save or share.
 */
export function ProgramFilterBar({ cities, fields }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [q, setQ] = useState(params.get("q") ?? "")
  const field = params.get("field") ?? ""
  const city = params.get("city") ?? ""
  const funding = params.get("funding") ?? ""
  const hasFilters = Boolean(params.get("q") || field || city || funding)

  // Keep the box in step when the visitor goes back or forward.
  useEffect(() => setQ(params.get("q") ?? ""), [params])

  function apply(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v)
      else sp.delete(k)
    }
    sp.delete("page")
    startTransition(() => {
      router.push(`${pathname}${sp.toString() ? `?${sp}` : ""}`, { scroll: false })
    })
  }

  return (
    <div className="transition-opacity" style={{ opacity: isPending ? 0.6 : 1 }}>
      <div className="grid gap-2.5 sm:grid-cols-[1fr_auto_auto_auto]">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            apply({ q: q.trim() })
          }}
        >
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a course or a university"
            aria-label="Search programmes"
            className="site-field"
          />
        </form>

        {fields.length > 0 && (
          <select value={field} onChange={(e) => apply({ field: e.target.value })} aria-label="Subject" className="site-field sm:w-44">
            <option value="">Any subject</option>
            {fields.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        )}

        {cities.length > 1 && (
          <select value={city} onChange={(e) => apply({ city: e.target.value })} aria-label="City" className="site-field sm:w-44">
            <option value="">Any city</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}

        <select value={funding} onChange={(e) => apply({ funding: e.target.value })} aria-label="Funding" className="site-field sm:w-44">
          {FUNDING_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setQ("")
            apply({ q: "", field: "", city: "", funding: "" })
          }}
          className="site-gold mt-3 text-[13.5px] font-medium underline underline-offset-4"
        >
          Clear filters
        </button>
      )}
    </div>
  )
}
