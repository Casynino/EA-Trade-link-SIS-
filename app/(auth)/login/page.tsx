"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { ArrowRight, Eye, EyeOff, Loader2, X } from "lucide-react"
import { gateButton, gateCard, gateField, gateLabel, safePath } from "@/components/auth/gate"

export default function LoginPage() {
  return <Suspense><LoginGate /></Suspense>
}

/**
 * One sign-in for everyone. Under the name stands a big "Karibu" and, close
 * under it, the plain words "Sign in" and "Sign up". The account itself knows
 * whether it is a student, a business or staff, so nobody picks that here.
 */
function LoginGate() {
  const router = useRouter()
  const params = useSearchParams()

  const staff = params.get("type") === "admin"
  const next = params.get("callbackUrl") || params.get("redirect") || ""
  const [open, setOpen] = useState(staff || !!next || params.get("open") === "1")
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const opener = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        window.setTimeout(() => opener.current?.focus(), 40)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password || loading) return
    setLoading(true)
    setError("")
    try {
      const result = await signIn("credentials", { email, password, redirect: false })
      if (result?.error) {
        setError("The email or password is not correct.")
        return
      }
      const session = await (await fetch("/api/auth/session")).json().catch(() => null)
      const isAdmin = session?.user?.accountType === "ADMIN"
      router.push(isAdmin ? "/admin/dashboard" : safePath(next))
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const signUp = next ? `/register?redirect=${encodeURIComponent(next)}` : "/register"

  if (open) {
    return (
      <div role="dialog" aria-labelledby="signin-title" className={gateCard}>
        <div className="mb-5 flex items-center justify-between">
          <h1 id="signin-title" className="text-[2rem] font-extrabold leading-none tracking-[-0.04em]">{staff ? "Staff sign in" : "Sign in"}</h1>
          <button type="button" aria-label="Close" onClick={() => setOpen(false)}
            className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-white/55 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        {next && !staff && <p className="mb-4 text-[14px] text-[rgba(243,241,234,0.66)]">Sign in to continue.</p>}

        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="email" className={gateLabel}>Email</label>
            <input id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required
              value={email} onChange={(e) => setEmail(e.target.value)} className={gateField} />
          </div>
          <div>
            <label htmlFor="password" className={gateLabel}>Password</label>
            <div className="relative">
              <input id="password" type={showPw ? "text" : "password"} autoComplete="current-password" required
                value={password} onChange={(e) => setPassword(e.target.value)} className={`${gateField} pr-12`} />
              <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-white/45 hover:text-white">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-400/30 px-3.5 py-2.5 text-[14px] text-red-300">{error}</p>}
          <button type="submit" disabled={loading || !email || !password} className={gateButton}>
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Signing in…</> : <>Sign in<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></>}
          </button>
        </form>

        {!staff && (
          <p className="mt-7 text-[14px] text-[rgba(243,241,234,0.66)]">
            New here?{" "}
            <Link href={signUp} className="font-semibold text-[#d4af37] underline-offset-4 hover:underline">Create an account</Link>
          </p>
        )}
      </div>
    )
  }

  const word = "group inline-flex min-h-11 items-center text-[17px] font-medium text-[#f3f1ea]"
  return (
    <div className="flex flex-col items-center text-center">
      <h1
        className="site-rise text-[3.4rem] font-extrabold leading-none tracking-[-0.045em] [text-shadow:0_2px_24px_rgba(4,7,20,0.6)] sm:text-[4.6rem]"
        style={{ fontFamily: "var(--font-archivo), ui-sans-serif, system-ui, sans-serif", animationDelay: "0.1s" }}
      >
        Karibu<span className="site-dot">.</span>
      </h1>
      <div className="site-rise mt-3 flex items-center gap-7" style={{ animationDelay: "0.22s" }}>
        <button ref={opener} type="button" onClick={() => setOpen(true)} className={word}>
          <span className="inline-flex items-center gap-2 border-b border-[#d4af37] pb-1">
            Sign in
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </button>
        <Link href={signUp} className={word}>
          <span className="border-b border-white/35 pb-1 transition-colors group-hover:border-[#d4af37]">Sign up</span>
        </Link>
      </div>
    </div>
  )
}
