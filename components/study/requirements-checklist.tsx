"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Check } from "lucide-react"

type Doc = { id: string; label: string; required: boolean; hint?: string }
type Uploaded = { type: string; name: string; url: string }

/** The documents a student completes after pre-admission, one upload per line. */
export function RequirementsChecklist({
  applicationId, docs, uploaded, whatsapp,
}: {
  applicationId: string
  docs: Doc[]
  uploaded: Uploaded[]
  whatsapp: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const slot = useRef<Doc | null>(null)

  const fileFor = (d: Doc) => [...uploaded].reverse().find((u) => u.type === d.id)
  const isVideo = (d: Doc) => /video/i.test(d.id) || /video/i.test(d.label)
  const need = docs.filter((d) => d.required && !isVideo(d))
  const done = need.filter((d) => fileFor(d)).length

  async function send(file: File) {
    const d = slot.current
    if (!d) return
    setError("")
    setBusy(d.id)
    try {
      const form = new FormData()
      form.append("file", file)
      const up = await fetch("/api/upload", { method: "POST", body: form })
      const upData = await up.json().catch(() => ({}))
      if (!up.ok) throw new Error(upData.error || "Upload failed.")
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documents: [{ url: upData.url, name: upData.name ?? file.name, type: d.id, label: d.label }] }),
      })
      if (!res.ok) throw new Error("The file was uploaded but could not be saved. Please try again.")
      router.refresh()
    } catch (e: any) {
      setError(e?.message || "Upload failed. Please try again.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">Documents to complete</h3>
        <p className="text-xs tabular-nums text-white/50">{done} of {need.length} uploaded</p>
      </div>
      <p className="mt-1 text-xs text-white/45">PDF or a clear photo, up to 16MB each.</p>

      <input
        ref={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void send(f) }}
      />

      <ul className="mt-3 divide-y divide-white/[0.06]">
        {docs.map((d, i) => {
          const file = fileFor(d)
          return (
            <li key={d.id} className="flex items-center gap-3 py-3">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums ${file ? "bg-emerald-400/15 text-emerald-400" : "border border-white/15 text-white/45"}`}>
                {file ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white/85">{d.label}{!d.required && <span className="text-white/35"> (optional)</span>}</p>
                {file
                  ? <a href={file.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-white/45 underline-offset-2 hover:underline">{file.name}</a>
                  : d.hint && <p className="text-xs text-white/40">{d.hint}</p>}
              </div>
              {isVideo(d) ? (
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer"
                  className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/80 hover:border-white/40">Send on WhatsApp</a>
              ) : (
                <button
                  type="button" disabled={busy !== null}
                  onClick={() => { slot.current = d; input.current?.click() }}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium disabled:opacity-50 ${file ? "border border-white/15 text-white/60 hover:border-white/40" : "bg-[#d4af37] text-[#070b1c] hover:opacity-90"}`}
                >
                  {busy === d.id ? "Uploading…" : file ? "Replace" : "Upload"}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {error && <p role="alert" className="mt-3 rounded-xl border border-red-400/30 px-4 py-3 text-sm text-red-300">{error}</p>}
    </section>
  )
}
