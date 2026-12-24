import Link from "next/link"
import { Globe2, Mail, MessageCircle } from "lucide-react"
import { STUDY_LEVELS } from "@/lib/study-levels"

const COLUMNS = [
  {
    title: "Study in China",
    links: [
      ...STUDY_LEVELS.map((l) => ({ href: `/programs/${l.slug}`, label: l.label })),
      { href: "/universities", label: "All Universities" },
      { href: "/scholarships", label: "Scholarships" },
    ],
  },
  {
    title: "Business Services",
    links: [
      { href: "/business/visa", label: "Business Visa" },
      { href: "/business/events", label: "Canton Fair & Expos" },
      { href: "/business/factory-visits", label: "Factory Visits" },
      { href: "/business/sourcing", label: "Product Sourcing" },
      { href: "/exchange", label: "RMB ↔ TZS Exchange" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/apply-to-china", label: "Start an Application" },
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create an account" },
    ],
  },
]

export function PublicFooter() {
  return (
    <footer
      className="relative z-10"
      style={{ background: "rgba(4,8,22,0.95)", borderTop: "1px solid rgba(255,255,255,0.07)" }}
    >
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl"
                style={{ background: "linear-gradient(135deg,#C8102E,#0F2557)" }}
              >
                <Globe2 className="h-5 w-5 text-white" />
              </div>
              <span className="text-sm font-bold text-white">EA Trade Link</span>
            </Link>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed" style={{ color: "rgba(255,255,255,0.42)" }}>
              We place East African students in Chinese universities and help East
              African businesses trade with China — applications, visas, factory
              visits and sourcing, handled end to end.
            </p>
            <div className="mt-5 space-y-2 text-[13px]" style={{ color: "rgba(255,255,255,0.42)" }}>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <a href="mailto:info@eatradelink.com" className="hover:text-white/70">
                  info@eatradelink.com
                </a>
              </p>
              <p className="flex items-center gap-2">
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                <a href="https://wa.me/255672037939" target="_blank" rel="noopener noreferrer" className="hover:text-white/70">
                  Chat with us on WhatsApp
                </a>
              </p>
            </div>
          </div>

          {/* Link columns */}
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
                {col.title}
              </p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link
                      href={l.href}
                      className="text-[13px] transition-colors hover:text-white"
                      style={{ color: "rgba(255,255,255,0.42)" }}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div
          className="mt-12 flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}
        >
          <p className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>
            © {new Date().getFullYear()} EA Trade Link. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
