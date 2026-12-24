"use client"

import { useSession } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

const CHOICES = [
  {
    type: "student",
    title: "Study",
    text: "Universities, scholarships and language programmes in China and Malaysia.",
    dest: "/apply-to-china",
  },
  {
    type: "business",
    title: "Business",
    text: "Business visa, factory visits, Canton Fair, trade events and product sourcing.",
    dest: "/apply-visa",
  },
] as const

/** The two ways in. A signed-in person goes straight on; anyone else makes an account first. */
export function StartChoices() {
  const { data: session, status } = useSession()
  const router = useRouter()
  // Keep where the person was going through the whole sign-up
  const redirectTo = useSearchParams().get("redirect") || null

  const go = (type: string, fallback: string) => {
    if (status === "loading") return
    const dest = redirectTo ?? fallback
    router.push(session?.user ? dest : `/register?type=${type}&redirect=${encodeURIComponent(dest)}`)
  }

  return (
    <div className="site-wrap pb-6">
      <ul className="site-rule max-w-2xl">
        {CHOICES.map((c) => (
          <li key={c.type} className="site-line">
            <button
              type="button"
              onClick={() => go(c.type, c.dest)}
              className="group flex w-full items-center justify-between gap-6 py-6 text-left"
            >
              <span>
                <span className="site-h2 block transition-colors group-hover:text-[color:var(--gold)]">{c.title}</span>
                <span className="site-dim mt-2 block max-w-md text-[15px] leading-relaxed">{c.text}</span>
              </span>
              <ArrowRight className="site-gold h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
            </button>
          </li>
        ))}
      </ul>
      {!session?.user && (
        <p className="site-dim mt-6 text-[14.5px]">
          Already have an account?{" "}
          <Link
            href={redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login?open=1"}
            className="site-gold font-medium"
          >
            Sign in
          </Link>
        </p>
      )}
    </div>
  )
}
