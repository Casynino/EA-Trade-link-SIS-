"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, X } from "lucide-react"

type Line = { id: string; label: string; required: boolean; hint?: string }

const SOURCE: Record<string, string> = {
  custom: "Your own list for this student.",
  programme: "From the programme the student is matched to.",
  standard: "The standard list for this level.",
}

/** The documents one student must complete after pre-admission. The admin can add or remove lines. */
export function StudyRequirementsAdmin({ applicationId, docs, source }: { applicationId: string; docs: Line[]; source: "custom" | "programme" | "standard" }) {
  const router = useRouter()
  const [lines, setLines] = useState<Line[]>(docs)
  const [label, setLabel] = useState("")
  const [hint, setHint] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)
  const changed = JSON.stringify(lines) !== JSON.stringify(docs)

  function add() {
    const name = label.trim()
    if (name.length < 2) return setError("Write the name of the document.")
    setError("")
    setSaved(false)
    setLines((l) => [...l, { id: "", label: name, required: true, ...(hint.trim() ? { hint: hint.trim() } : {}) }])
    setLabel("")
    setHint("")
  }

  async function save(items: Line[] | null) {
    setBusy(true)
    setError("")
    try {
      const res = await fetch(`/api/admin/applications/${applicationId}/requirements`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return setError(data.error || "Could not save the list.")
      setSaved(true)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  const field = "h-9 w-full rounded-lg bg-transparent px-3 text-sm outline-none"
  const line = { border: "1px solid rgba(255,255,255,0.15)" }

  return (
    <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
      <p className="text-sm font-bold">Requirements</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        What the student completes after pre-admission. {SOURCE[source]} The 4,000 RMB registration fee is always asked; it is not on this list.
      </p>

      <ol className="mt-3 space-y-1.5">
        {lines.map((d, i) => (
          <li key={`${d.id}-${i}`} className="flex items-start gap-2 rounded-xl px-3 py-2" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
            <span className="mt-0.5 w-5 shrink-0 text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm">{d.label}</p>
              {d.hint && <p className="text-[11px] text-muted-foreground">{d.hint}</p>}
            </div>
            <button
              type="button" aria-label={`Remove ${d.label}`} disabled={busy}
              onClick={() => { setSaved(false); setLines((l) => l.filter((_, k) => k !== i)) }}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-3 space-y-2">
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={160} placeholder="Add a document, e.g. Bank statement" className={field} style={line}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add() } }} />
        <input value={hint} onChange={(e) => setHint(e.target.value)} maxLength={200} placeholder="Short note for the student (optional)" className={field} style={line}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add() } }} />
        <button type="button" onClick={add} disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold" style={line}>
          <Plus className="h-3.5 w-3.5" /> Add to the list
        </button>
      </div>

      {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy || !changed || lines.length === 0} onClick={() => save(lines)}
          className="h-9 rounded-lg px-4 text-xs font-bold disabled:opacity-40" style={{ background: "#d4af37", color: "#070b1c" }}>
          {busy ? "Saving…" : "Save list"}
        </button>
        {source === "custom" && (
          <button type="button" disabled={busy} onClick={() => save(null)} className="h-9 rounded-lg px-3 text-xs font-medium text-muted-foreground hover:text-foreground">
            Go back to the standard list
          </button>
        )}
        {saved && !changed && <span className="text-xs text-emerald-400">Saved</span>}
      </div>
    </div>
  )
}
