"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { signIn } from "next-auth/react"
import { ArrowRight, Briefcase, Eye, EyeOff, GraduationCap, Loader2, X } from "lucide-react"
import { registerUser } from "@/actions/auth"
import { gateButton, gateCard, gateField, gateLabel, safePath } from "@/components/auth/gate"

const KINDS = [
  { value: "STUDENT", label: "Student", icon: GraduationCap, text: "Study abroad: programmes, scholarships and your application." },
  { value: "BUSINESS", label: "Business", icon: Briefcase, text: "Business visa, factory visits, trade fairs and money exchange." },
] as const

export default function RegisterPage() {
  return <Suspense><RegisterForm /></Suspense>
}

function RegisterForm() {
  const router = useRouter()
  const params = useSearchParams()

  const preType = params.get("type")?.toUpperCase() ?? ""
  const next = params.get("redirect") || params.get("next") || ""
  const [kind, setKind] = useState<string>(KINDS.some((k) => k.value === preType) ? preType : "")
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState("")

  const signInHref = next ? `/login?callbackUrl=${encodeURIComponent(next)}` : "/login?open=1"

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    if (!kind) return setError("Choose Student or Business first.")
    const fd = new FormData(e.currentTarget)
    const email = String(fd.get("email") ?? "")
    const password = String(fd.get("password") ?? "")
    fd.set("userTypes", JSON.stringify([kind]))
    setLoading(true)
    setError("")
    try {
      const result = await registerUser(fd)
      if (result?.error) return setError(result.error)
      // Sign in from the browser so the session cookie is set on every device
      const signedIn = await signIn("credentials", { email, password, redirect: false })
      if (signedIn?.error) {
        router.push("/login?open=1")
        return
      }
      router.push(safePath(next))
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const chosen = KINDS.find((k) => k.value === kind)

  return (
    <div className={gateCard}>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-[2rem] font-extrabold leading-none tracking-[-0.04em]">Create account</h1>
        <Link href="/login" aria-label="Close" className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-white/55 hover:text-white">
          <X className="h-4 w-4" />
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <fieldset>
          <legend className={gateLabel}>I am a</legend>
          <div className="mt-1 flex gap-7">
            {KINDS.map((k) => {
              const on = kind === k.value
              return (
                <button
                  key={k.value} type="button" aria-pressed={on}
                  onClick={() => { setKind(k.value); setError("") }}
                  className={`flex h-10 items-center gap-2 border-b text-[16px] font-medium transition-colors ${on ? "border-[#d4af37] text-[#f3f1ea]" : "border-transparent text-white/55 hover:text-white/85"}`}
                >
                  <k.icon className="h-4 w-4" style={{ color: on ? "#d4af37" : undefined }} aria-hidden />
                  {k.label}
                </button>
              )
            })}
          </div>
          {chosen && <p className="mt-2 text-[13px] leading-relaxed text-[rgba(243,241,234,0.6)]">{chosen.text}</p>}
        </fieldset>

        <div>
          <label htmlFor="name" className={gateLabel}>Full name</label>
          <input id="name" name="name" autoComplete="name" required minLength={2} className={gateField} />
        </div>
        <div>
          <label htmlFor="phone" className={gateLabel}>Phone <span className="text-white/35">(optional)</span></label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+255 7XX XXX XXX" className={gateField} />
        </div>
        <div>
          <label htmlFor="email" className={gateLabel}>Email</label>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required className={gateField} />
        </div>
        <div>
          <label htmlFor="password" className={gateLabel}>Password <span className="text-white/35">(8 characters or more)</span></label>
          <div className="relative">
            <input id="password" name="password" type={showPw ? "text" : "password"} autoComplete="new-password" required minLength={8} className={`${gateField} pr-12`} />
            <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-white/45 hover:text-white">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && <p role="alert" className="rounded-xl border border-red-400/30 px-3.5 py-2.5 text-[14px] text-red-300">{error}</p>}
        <button type="submit" disabled={loading} className={gateButton}>
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Creating…</> : <>Create account<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></>}
        </button>
      </form>

      <p className="mt-7 text-[14px] text-[rgba(243,241,234,0.66)]">
        Already have an account?{" "}
        <Link href={signInHref} className="font-semibold text-[#d4af37] underline-offset-4 hover:underline">Sign in</Link>
      </p>
    </div>
  )
}
