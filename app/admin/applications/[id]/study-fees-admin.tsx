"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check } from "lucide-react"

export type AdminFee = {
  id: string
  stageTitle: string
  label: string
  amount: number
  currency: string
  paid: boolean
  paidOn: string | null
  how: string | null
}

/** Fee lines of a study application. A due line can be recorded as paid outside the site. */
export function StudyFeesAdmin({ applicationId, fees }: { applicationId: string; fees: AdminFee[] }) {
  const router = useRouter()
  const [open, setOpen] = useState<string | null>(null)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function record(feeId: string) {
    if (!note.trim()) return setError("Write how it was paid, for example: cash at office, or the bank slip number.")
    setBusy(true)
    setError("")
    try {
      const res = await fetch(`/api/admin/applications/${applicationId}/fees`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeId, note }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return setError(data.error || "Could not record the payment.")
      setOpen(null)
      setNote("")
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
      <p className="text-sm font-bold">Fees</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        The student pays in the site by mobile money. If they paid you directly, record it here.
      </p>

      {fees.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No fees yet. The first 4,000 RMB shows when you issue the pre-admission; the rest when the JW arrives.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {fees.map((f) => (
            <li key={f.id} className="rounded-xl px-3 py-2.5" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm">{f.label}</p>
                  <p className="text-[11px] text-muted-foreground">{f.stageTitle}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums">{f.amount.toLocaleString("en-US")} {f.currency}</p>
              </div>
              {f.paid ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-400">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>Paid{f.paidOn ? ` on ${f.paidOn}` : ""}{f.how ? ` · ${f.how}` : ""}</span>
                </p>
              ) : open === f.id ? (
                <div className="mt-2 space-y-2">
                  <input
                    value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} autoFocus
                    placeholder="How was it paid? e.g. cash at office, CRDB slip 12345"
                    className="h-9 w-full rounded-lg bg-transparent px-3 text-sm outline-none"
                    style={{ border: "1px solid rgba(255,255,255,0.15)" }}
                  />
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} onClick={() => record(f.id)}
                      className="h-9 flex-1 rounded-lg text-xs font-semibold disabled:opacity-50"
                      style={{ background: "#D4AF37", color: "#05091a" }}>
                      {busy ? "Saving…" : "Confirm it is paid"}
                    </button>
                    <button type="button" disabled={busy} onClick={() => { setOpen(null); setError("") }}
                      className="h-9 rounded-lg px-3 text-xs text-muted-foreground" style={{ border: "1px solid rgba(255,255,255,0.12)" }}>
                      Cancel
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">This cannot be undone here. Confirm only after you have the money.</p>
                </div>
              ) : (
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <span className="text-xs" style={{ color: "#fbbf24" }}>Not paid</span>
                  <button type="button" onClick={() => { setOpen(f.id); setNote(""); setError("") }}
                    className="rounded-lg px-3 py-1.5 text-xs font-medium" style={{ border: "1px solid rgba(255,255,255,0.15)" }}>
                    Record payment
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  )
}
