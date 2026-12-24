"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowDown, Check, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Panel, Pill, Rows } from "@/components/dashboard/kit"
import { cn } from "@/lib/utils"
import { DIRECTIONS, EXCHANGE_STATUS_WORDS, METHODS, PURPOSES, methodsFor, money, type Direction, type Method, type Purpose } from "@/lib/exchange"

type Rate = { rmbToTzs: number; tzsToRmb: number; updatedAt: string }
type Mine = { id: string; status: string; direction: string; amount: number; currency: string; convertedAmount: number | null; payoutMethod: string | null; purpose: string | null; createdAt: string }

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
const tidy = (n: number, currency: string) => (Number.isFinite(n) && n > 0 ? String(+n.toFixed(currency === "TZS" ? 0 : 2)) : "")

/** One choice out of a few, as large buttons that are easy to press on a phone. */
function Choice<T extends string>({ label, value, onChange, options, cols = 2 }: { label: string; value: T | ""; onChange: (v: T) => void; options: { value: T; label: string; note?: string }[]; cols?: 2 | 3 }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-2", cols === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2")}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn("flex min-h-[52px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors", on ? "border-[#d4af37] bg-[#d4af37]/10" : "border-white/[0.12] hover:border-white/30")}
          >
            <span className="min-w-0">
              <span className={cn("block text-[14px] font-semibold leading-tight", on ? "text-white" : "text-white/80")}>{o.label}</span>
              {o.note && <span className="mt-1 block text-[12px] leading-snug text-white/50">{o.note}</span>}
            </span>
            <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", on ? "border-[#d4af37] bg-[#d4af37] text-[#070b1c]" : "border-white/25")}>{on && <Check className="h-3 w-3" strokeWidth={3} />}</span>
          </button>
        )
      })}
    </div>
  )
}

const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <section className="border-t border-white/[0.08] pt-5 first:border-0 first:pt-0">
    <h3 className="mb-3 flex items-center gap-2.5 text-[14px] font-semibold text-white">
      <span className="dash-num grid h-6 w-6 place-items-center rounded-full bg-[#d4af37]/15 text-[12px] text-[#ecd27a]">{n}</span>
      {title}
    </h3>
    {children}
  </section>
)

export function ExchangeDesk({ rate, me, mine }: { rate: Rate | null; me: { name: string; email: string; phone: string }; mine: Mine[] }) {
  const router = useRouter()
  const [direction, setDirection] = useState<Direction>("TZS_TO_RMB")
  const [pay, setPay] = useState("")
  const [get, setGet] = useState("")
  const [purpose, setPurpose] = useState<Purpose | "">("")
  const [supplierName, setSupplierName] = useState("")
  const [method, setMethod] = useState<Method | "">("")
  const [payoutName, setPayoutName] = useState("")
  const [payoutAccount, setPayoutAccount] = useState("")
  const [payoutBank, setPayoutBank] = useState("")
  const [fullName, setFullName] = useState(me.name)
  const [phone, setPhone] = useState(me.phone)
  const [notes, setNotes] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState<{ pay: string; get: string } | null>(null)

  const d = DIRECTIONS[direction]
  // how much of the money received one unit of the money paid buys, today
  const k = rate ? (direction === "RMB_TO_TZS" ? rate.rmbToTzs : rate.tzsToRmb) : 0
  // always said the way people say it: the price of one RMB in shillings
  const price = rate ? (direction === "RMB_TO_TZS" ? rate.rmbToTzs : 1 / rate.tzsToRmb) : 0
  const m = method ? METHODS[method] : null

  const turn = (next: Direction) => {
    if (next === direction) return
    setDirection(next); setMethod(""); setPayoutAccount(""); setPayoutBank(""); setPay(""); setGet("")
  }
  const onPay = (v: string) => { setPay(v); setGet(k ? tidy(Number(v) * k, d.get) : "") }
  const onGet = (v: string) => { setGet(v); setPay(k ? tidy(Number(v) / k, d.pay) : "") }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    const amount = Number(pay)
    if (!(amount > 0)) return setError("Enter the amount.")
    if (!purpose) return setError("Tell us what the money is for.")
    if (!method || !m) return setError("Choose how the money should be received.")
    if (payoutName.trim().length < 2 || payoutAccount.trim().length < 4) return setError("Fill in the name and the account that receives the money.")
    if (m.bank && !payoutBank.trim()) return setError(`Add the ${m.bank.toLowerCase()}.`)
    if (fullName.trim().length < 2 || phone.trim().length < 9) return setError("Add your name and a phone number we can reach you on.")
    setBusy(true)
    try {
      const res = await fetch("/api/exchange/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, email: me.email, direction, amount, purpose, supplierName: supplierName || undefined, payoutMethod: method, payoutName, payoutAccount, payoutBank: payoutBank || undefined, notes: notes || undefined }),
      })
      if (!res.ok) return setError((await res.json().catch(() => null))?.error || "Something went wrong. Please try again.")
      setSent({ pay: money(amount, d.pay), get: k ? money(amount * k, d.get) : "" })
      setPay(""); setGet(""); setNotes("")
      router.refresh()
    } catch {
      setError("No connection. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="dash">
      <header className="px-1">
        <h1 className="dash-display text-[28px] leading-tight text-white sm:text-[34px]">Money exchange<span className="text-[#d4af37]">.</span></h1>
        <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/60">Pay a supplier in China or send money for your own use. Tell us the amount and where it should arrive; our team confirms the rate and tells you how to pay.</p>
      </header>

      <div className="grid gap-3.5 xl:grid-cols-3 xl:gap-[18px]">
        <div className="xl:col-span-2">
          {sent ? (
            <Panel>
              <div className="flex flex-col items-center px-2 py-8 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-[#d4af37] text-[#070b1c]"><Check className="h-6 w-6" strokeWidth={2.6} /></span>
                <h2 className="mt-4 text-[20px] font-semibold text-white">Request received</h2>
                <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-white/65">
                  {sent.pay}{sent.get && <> for about {sent.get}</>}. Our team will call you to confirm the rate and how to pay. Nothing is paid yet.
                </p>
                <button type="button" onClick={() => setSent(null)} className="mt-6 inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-[13.5px] font-semibold text-white hover:border-white/45">Make another request</button>
              </div>
            </Panel>
          ) : (
            <Panel>
              <form onSubmit={submit} className="grid gap-5" noValidate>
                <Step n={1} title="What do you want to do?">
                  <Choice
                    label="Direction"
                    value={direction}
                    onChange={turn}
                    options={[
                      { value: "TZS_TO_RMB", label: DIRECTIONS.TZS_TO_RMB.label, note: "You pay in TZS, they get RMB" },
                      { value: "RMB_TO_TZS", label: DIRECTIONS.RMB_TO_TZS.label, note: "You pay in RMB, they get TZS" },
                    ]}
                  />
                </Step>

                <Step n={2} title="How much?">
                  <div className="grid gap-2">
                    <div className="rounded-xl border border-white/[0.12] px-4 py-3 focus-within:border-[#d4af37]/70">
                      <Label htmlFor="ex-pay" className="text-[12px] font-medium text-white/55">You pay</Label>
                      <div className="mt-1 flex items-baseline gap-3">
                        <input id="ex-pay" inputMode="decimal" autoComplete="off" placeholder="0" value={pay} onChange={(e) => onPay(e.target.value.replace(/[^0-9.]/g, ""))} className="dash-num w-full min-w-0 bg-transparent text-[26px] leading-none text-white outline-none placeholder:text-white/25" />
                        <span className="dash-num text-[15px] text-white/60">{d.pay}</span>
                      </div>
                    </div>
                    <div className="-my-3.5 z-[1] mx-auto grid h-7 w-7 place-items-center rounded-full border border-white/[0.12] bg-[#0e1328] text-white/60" aria-hidden><ArrowDown className="h-3.5 w-3.5" /></div>
                    <div className="rounded-xl border border-white/[0.12] px-4 py-3 focus-within:border-[#d4af37]/70">
                      <Label htmlFor="ex-get" className="text-[12px] font-medium text-white/55">{direction === "TZS_TO_RMB" ? "They receive" : "You receive"}</Label>
                      <div className="mt-1 flex items-baseline gap-3">
                        <input id="ex-get" inputMode="decimal" autoComplete="off" placeholder="0" value={get} disabled={!k} onChange={(e) => onGet(e.target.value.replace(/[^0-9.]/g, ""))} className="dash-num w-full min-w-0 bg-transparent text-[26px] leading-none text-[#ecd27a] outline-none placeholder:text-white/25 disabled:opacity-50" />
                        <span className="dash-num text-[15px] text-white/60">{d.get}</span>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[12.5px] leading-snug text-white/50">
                    {rate ? <>Today: 1 RMB = {money(price, "TZS")}. You can type in either box. The final rate is confirmed by our team before you pay.</> : "The rate is confirmed by our team after you send the request."}
                  </p>
                </Step>

                <Step n={3} title="What is the money for?">
                  <Choice label="Purpose" value={purpose} onChange={setPurpose} options={[{ value: "SUPPLIER", label: PURPOSES.SUPPLIER }, { value: "PERSONAL", label: PURPOSES.PERSONAL }]} />
                  {purpose === "SUPPLIER" && (
                    <div className="mt-3 space-y-1.5">
                      <Label htmlFor="ex-supplier">Supplier or company name <span className="text-white/40">(optional)</span></Label>
                      <Input id="ex-supplier" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} maxLength={160} />
                    </div>
                  )}
                </Step>

                <Step n={4} title="How should the money be received?">
                  <Choice label="Way to receive" cols={methodsFor(direction).length === 3 ? 3 : 2} value={method} onChange={(v) => { setMethod(v); setPayoutBank("") }} options={methodsFor(direction).map((v) => ({ value: v, label: METHODS[v].label }))} />
                  {m && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="ex-holder">Name on the account</Label>
                        <Input id="ex-holder" value={payoutName} onChange={(e) => setPayoutName(e.target.value)} maxLength={120} autoComplete="off" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="ex-account">{m.account}</Label>
                        <Input id="ex-account" value={payoutAccount} onChange={(e) => setPayoutAccount(e.target.value)} maxLength={80} autoComplete="off" placeholder={m.hint} />
                      </div>
                      {m.bank && (
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label htmlFor="ex-bank">{m.bank}</Label>
                          <Input id="ex-bank" value={payoutBank} onChange={(e) => setPayoutBank(e.target.value)} maxLength={120} autoComplete="off" />
                        </div>
                      )}
                    </div>
                  )}
                </Step>

                <Step n={5} title="How do we reach you?">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ex-name">Your name</Label>
                      <Input id="ex-name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={120} autoComplete="name" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ex-phone">Phone number</Label>
                      <Input id="ex-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} autoComplete="tel" placeholder="+255..." />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="ex-notes">Anything we should know <span className="text-white/40">(optional)</span></Label>
                      <Textarea id="ex-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
                    </div>
                  </div>
                </Step>

                {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-[13.5px] text-red-200">{error}</p>}
                <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#d4af37] text-[14.5px] font-semibold text-[#070b1c] hover:opacity-90 disabled:opacity-60">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send request
                </button>
                <p className="-mt-2 text-center text-[12px] text-white/45">Sending a request does not take any money.</p>
              </form>
            </Panel>
          )}
        </div>

        <div className="grid content-start gap-3.5 xl:gap-[18px]">
          <Panel title="Today's rate" note={rate ? `Set on ${day(rate.updatedAt)}` : undefined}>
            {rate ? (
              <dl className="space-y-3">
                <div className="flex items-baseline justify-between gap-3"><dt className="text-[13.5px] text-white/65">Send to China, 1 RMB costs</dt><dd className="dash-num text-[18px] text-white">{money(1 / rate.tzsToRmb, "TZS")}</dd></div>
                <div className="flex items-baseline justify-between gap-3"><dt className="text-[13.5px] text-white/65">Receive here, 1 RMB gives</dt><dd className="dash-num text-[18px] text-white">{money(rate.rmbToTzs, "TZS")}</dd></div>
              </dl>
            ) : (
              <p className="text-[13.5px] text-white/60">No rate has been set yet. Send your request and our team will give you the rate.</p>
            )}
          </Panel>

          <Panel title="My requests" note="The latest first">
            <Rows
              empty="You have not asked for an exchange yet."
              rows={mine.map((r) => {
                const to = DIRECTIONS[r.direction as Direction]?.get ?? ""
                return {
                  key: r.id,
                  title: `${money(r.amount, r.currency)}${r.convertedAmount ? ` → ${money(r.convertedAmount, to)}` : ""}`,
                  sub: [r.payoutMethod && METHODS[r.payoutMethod as Method]?.label, r.purpose && PURPOSES[r.purpose as Purpose], day(r.createdAt)].filter(Boolean).join(" · "),
                  right: <Pill status={r.status} label={EXCHANGE_STATUS_WORDS[r.status]} />,
                }
              })}
            />
          </Panel>
        </div>
      </div>
    </div>
  )
}
