"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState, useTransition } from "react"

export function UniversitySearch({ cities }: { cities: string[] }) {
  const router = useRouter()
  const params = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [q, setQ] = useState(params.get("q") ?? "")
  const city = params.get("city") ?? ""

  useEffect(() => setQ(params.get("q") ?? ""), [params])

  function apply(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v)
      else sp.delete(k)
      sp.delete("page")
    }
    startTransition(() => {
      router.push(`/universities${sp.toString() ? `?${sp}` : ""}`, { scroll: false })
    })
  }

  return (
    <div className="grid gap-2.5 transition-opacity sm:grid-cols-[1fr_auto]" style={{ opacity: isPending ? 0.6 : 1 }}>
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
          placeholder="Search a university or a city"
          aria-label="Search universities"
          className="site-field"
        />
      </form>
      {cities.length > 1 && (
        <select value={city} onChange={(e) => apply({ city: e.target.value })} aria-label="City" className="site-field sm:w-48">
          <option value="">Any city</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      )}
    </div>
  )
}
