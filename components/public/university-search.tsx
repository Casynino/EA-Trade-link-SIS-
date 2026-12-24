"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { Search, X, Loader2 } from "lucide-react"

export function UniversitySearch({ cities }: { cities: string[] }) {
  const router = useRouter()
  const params = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [q, setQ] = useState(params.get("q") ?? "")
  const city = params.get("city") ?? ""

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
      router.push(`/universities${sp.toString() ? `?${sp}` : ""}`, { scroll: false })
    })
  }

  const fieldStyle = {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.12)",
    color: "white",
  } as const

  return (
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
          placeholder="Search a university by name or city…"
          aria-label="Search universities"
          className="w-full rounded-xl py-2.5 pl-10 pr-10 text-sm outline-none transition-colors placeholder:text-white/30 focus:border-white/25"
          style={fieldStyle}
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
        value={city}
        onChange={(e) => apply({ city: e.target.value })}
        aria-label="Filter by city"
        className="rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-white/25 sm:w-48"
        style={fieldStyle}
      >
        <option value="">Any city</option>
        {cities.map((c) => (
          <option key={c} value={c} style={{ background: "#0a1026" }}>
            {c}
          </option>
        ))}
      </select>

      {isPending && (
        <span className="flex items-center gap-1.5 text-[12px]" style={{ color: "rgba(255,255,255,0.4)" }}>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        </span>
      )}
    </div>
  )
}
