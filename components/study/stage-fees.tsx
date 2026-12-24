"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Check } from "lucide-react"

export type FeeLineView = {
  id: string
  label: string
  amount: number
  currency: string
  paid: boolean
  paidOn: string | null
  tzs: number | null
}
export type FeeStageView = {
  stage: string
  title: string
  /** False while the stage has not been reached: shown as what comes later. */
  open: boolean
  lines: FeeLineView[]
  dueTzs: number | null
  /** Why paying inside the site is not possible right now, if it is not. */
  blocked: string | null
}

const tzs = (n: number) => `TZS ${Math.round(n).toLocaleString("en-US")}`
const foreign = (l: { amount: number; currency: string }) => `${l.amount.toLocaleString("en-US")} ${l.currency}`

/** 0712 345 678, 712345678 or +255712345678 → true when it is a Tanzanian mobile number. */
function validPhone(raw: string) {
  const d = raw.replace(/\D/g, "")
  const local = d.startsWith("255") ? d.slice(3) : d.startsWith("0") ? d.slice(1) : d
  return /^[67]\d{8}$/.test(local)
}

const MARKS = [
  { name: "M-Pesa", cls: "bg-[#e60000] text-white", body: "m-pesa" },
  { name: "Airtel Money", cls: "bg-white text-[#e40000]", body: "airtel" },
  { name: "Mixx by Yas", cls: "bg-[#0b2a7a] text-[#ffd100]", body: "mixx" },
  { name: "HaloPesa", cls: "bg-[#f15a22] text-white", body: "halopesa" },
]

export function StageFees({
  applicationId, applicationType, stages, defaultPhone, rateLine,
}: {
  applicationId: string
  applicationType: string
  stages: FeeStageView[]
  defaultPhone: string
  rateLine: string | null
}) {
  const router = useRouter()
  const [phone, setPhone] = useState(defaultPhone)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [waiting, setWaiting] = useState<{ paymentId: string; stage: string; phone: string; amount: number } | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!waiting) return
    let n = 0
    timer.current = setInterval(async () => {
      if (document.hidden) return
      if (++n > 84) { // about seven minutes
        if (timer.current) clearInterval(timer.current)
        setWaiting(null)
        setError("We did not get an answer from your phone. If money left your account, do not pay again: message us and we will check.")
        return
      }
      const r = await fetch(`/api/payments/status/${waiting.paymentId}`).then((x) => x.json()).catch(() => null)
      if (r?.status === "COMPLETED") {
        if (timer.current) clearInterval(timer.current)
        setWaiting(null)
        router.refresh()
      } else if (r?.status === "FAILED" || r?.status === "EXPIRED") {
        if (timer.current) clearInterval(timer.current)
        setWaiting(null)
        setError("That payment did not go through. Nothing was taken. You can try again.")
      }
    }, 5000)
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [waiting, router])

  async function pay(stage: FeeStageView) {
    if (!validPhone(phone)) return setError("Check the phone number that will pay.")
    setError("")
    setBusy(stage.stage)
    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, applicationType, feeStage: stage.stage, method: "mobile_money", phone }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return setError(data.error || "We could not start the payment. Please try again.")
      if (data.status === "COMPLETED") return router.refresh()
      setWaiting({ paymentId: data.paymentId, stage: stage.stage, phone, amount: stage.dueTzs ?? 0 })
    } catch {
      setError("No connection. Please try again.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      {stages.map((s) => {
        const due = s.lines.filter((l) => !l.paid)
        const allPaid = s.open && due.length === 0
        const isWaiting = waiting?.stage === s.stage
        return (
          <section key={s.stage} className={`rounded-2xl border p-5 ${s.open ? "border-white/10 bg-white/[0.03]" : "border-white/[0.06]"}`}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className={`text-sm font-semibold ${s.open ? "text-white" : "text-white/45"}`}>{s.title}</h3>
              {allPaid && <span className="flex items-center gap-1 text-xs font-medium text-emerald-400"><Check className="h-3.5 w-3.5" />Paid</span>}
              {!s.open && <span className="text-xs text-white/35">Later</span>}
            </div>

            <ul className="mt-3 divide-y divide-white/[0.06]">
              {s.lines.map((l) => (
                <li key={l.id} className="flex items-start justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <p className={`text-sm ${s.open ? "text-white/85" : "text-white/45"}`}>{l.label}</p>
                    {l.paid && <p className="mt-0.5 text-xs text-emerald-400/80">Paid{l.paidOn ? ` on ${l.paidOn}` : ""}</p>}
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className={`text-sm font-medium ${l.paid ? "text-white/40 line-through" : s.open ? "text-white" : "text-white/45"}`}>{foreign(l)}</p>
                    {!l.paid && l.tzs != null && <p className="text-xs text-white/40">{tzs(l.tzs)}</p>}
                  </div>
                </li>
              ))}
            </ul>

            {s.open && due.length > 0 && !isWaiting && (
              <div className="mt-3 border-t border-white/[0.08] pt-4">
                {s.dueTzs != null && !s.blocked ? (
                  <>
                    <div className="flex items-baseline justify-between">
                      <p className="text-sm text-white/60">To pay now</p>
                      <p className="text-xl font-semibold tabular-nums text-[#d4af37]">{tzs(s.dueTzs)}</p>
                    </div>
                    <label className="mt-4 block">
                      <span className="text-xs text-white/50">Mobile money number that will pay</span>
                      <input
                        type="tel" inputMode="tel" autoComplete="tel" value={phone}
                        onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678"
                        className="mt-1.5 h-12 w-full rounded-xl border border-white/15 bg-transparent px-4 text-base tabular-nums text-white outline-none placeholder:text-white/25 focus:border-[#d4af37]"
                      />
                    </label>
                    <button
                      type="button" onClick={() => pay(s)} disabled={busy !== null || waiting !== null}
                      className="mt-3 h-12 w-full rounded-xl bg-[#d4af37] text-sm font-semibold text-[#070b1c] transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {busy === s.stage ? "Sending the request…" : `Pay ${tzs(s.dueTzs)}`}
                    </button>
                    <div className="mt-4 grid justify-items-center gap-1.5 text-[11px] text-white/40">
                      <span role="img" aria-label="M-Pesa, Airtel Money, Mixx by Yas and HaloPesa" className="flex items-center gap-1">
                        {MARKS.map((m) => (
                          <span key={m.name} title={m.name} className={`inline-flex h-4 w-[2.4rem] items-center justify-center rounded-[4px] text-[7.5px] font-bold leading-none ${m.cls}`}>{m.body}</span>
                        ))}
                      </span>
                      <p>Powered by <b className="font-semibold text-white/70">nTZS</b></p>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-white/60">{s.blocked ?? "Please pay at our office and we will record it here."}</p>
                )}
              </div>
            )}

            {isWaiting && waiting && (
              <div className="mt-3 border-t border-white/[0.08] pt-4" role="status">
                <h4 className="text-base font-semibold text-white">Finish paying on your phone</h4>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-center tabular-nums">
                  <div className="rounded-xl border border-white/10 px-2 py-2.5"><dt className="text-xs text-white/45">To pay</dt><dd className="text-sm font-semibold text-white">{tzs(waiting.amount)}</dd></div>
                  <div className="rounded-xl border border-white/10 px-2 py-2.5"><dt className="text-xs text-white/45">Request sent to</dt><dd className="text-sm font-semibold text-white">{waiting.phone}</dd></div>
                </dl>
                <ol className="mt-4 grid gap-2.5">
                  {["Open the payment request on that phone", "Enter your mobile money PIN", "This page changes to Paid by itself"].map((x, n) => (
                    <li key={x} className="flex items-center gap-3 text-sm text-white/80">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-[#070b1c]">{n + 1}</span>{x}
                    </li>
                  ))}
                </ol>
                <p className="mt-4 flex items-center gap-2.5 text-sm text-white/50"><span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-[#d4af37]" />Waiting for your payment</p>
              </div>
            )}
          </section>
        )
      })}

      {error && <p role="alert" className="rounded-xl border border-red-400/30 px-4 py-3 text-sm text-red-300">{error}</p>}
      {rateLine && <p className="text-xs text-white/35">{rateLine} All payments are made in Tanzanian shillings.</p>}
    </div>
  )
}
