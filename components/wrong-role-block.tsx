import Link from "next/link"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { PublicShell } from "@/components/public/public-shell"

type Role = "STUDENT" | "BUSINESS"

const ROLE_META: Record<Role, { label: string; registerHref: string }> = {
  STUDENT: { label: "student", registerHref: "/register?type=student" },
  BUSINESS: { label: "business", registerHref: "/register?type=business" },
}

interface WrongRoleBlockProps {
  currentRole: Role
  requiredRole: Role
  oppTitle?: string
  backHref?: string
  variant?: "page" | "inline"
}

/** Shown when a signed-in person opens something meant for the other kind of account. */
export function WrongRoleBlock({ requiredRole, oppTitle, backHref = "/", variant = "page" }: WrongRoleBlockProps) {
  const req = ROLE_META[requiredRole]

  const actions = (
    <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-4">
      <Link href={req.registerHref} className="site-btn">
        Create a {req.label} account
        <ArrowRight className="h-4 w-4" />
      </Link>
      <Link href="/login?open=1" className="site-link">
        Sign in with another account
      </Link>
    </div>
  )

  if (variant === "inline") {
    return (
      <div>
        <p className="site-dim text-[14.5px] leading-relaxed">This one needs a {req.label} account.</p>
        {actions}
      </div>
    )
  }

  return (
    <PublicShell>
      <div className="site-wrap pb-10 pt-10 sm:pt-14">
        <Link
          href={backHref}
          className="site-dim inline-flex min-h-9 items-center gap-1.5 text-[13.5px] transition-colors hover:text-[color:var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
        {oppTitle && <p className="site-gold mt-5 text-[13.5px] font-medium">{oppTitle}</p>}
        <h1 className="site-h1 mt-2 max-w-2xl">
          You need a {req.label} account<span className="site-dot">.</span>
        </h1>
        <p className="site-dim mt-3 max-w-md text-[15.5px] leading-relaxed">
          This is for {req.label} accounts. Create one, or sign in with one you already have.
        </p>
        {actions}
      </div>
    </PublicShell>
  )
}
