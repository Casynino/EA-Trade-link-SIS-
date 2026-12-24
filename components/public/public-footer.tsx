import Link from "next/link"
import { Wordmark } from "./public-nav"

const COLUMNS = [
  {
    title: "Study",
    links: [
      { href: "/programs", label: "Programmes" },
      { href: "/universities", label: "Universities" },
      { href: "/scholarships", label: "Scholarships" },
      { href: "/apply-to-china", label: "Start an application" },
    ],
  },
  {
    title: "Business",
    links: [
      { href: "/business/visa", label: "Business visa" },
      { href: "/business/events", label: "Canton Fair & expos" },
      { href: "/business/factory-visits", label: "Factory visits" },
      { href: "/business/sourcing", label: "Product sourcing" },
    ],
  },
  {
    title: "More",
    links: [
      { href: "/jobs", label: "Jobs" },
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create an account" },
    ],
  },
]

export function PublicFooter() {
  return (
    <footer className="site-rule mt-20">
      <div className="site-wrap grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="site-dim mt-3 max-w-[17rem] text-[13.5px] leading-relaxed">
            Study abroad and business with China, handled from Tanzania.
          </p>
          <p className="mt-5 text-[13.5px]">
            <a href="mailto:info@eatradelink.com" className="site-dim transition-colors hover:text-[color:var(--ink)]">
              info@eatradelink.com
            </a>
          </p>
          <p className="mt-1.5 text-[13.5px]">
            <a
              href="https://wa.me/255672037939"
              target="_blank"
              rel="noopener noreferrer"
              className="site-dim transition-colors hover:text-[color:var(--ink)]"
            >
              WhatsApp us
            </a>
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="text-[13.5px] font-semibold">{col.title}</p>
            <ul className="mt-3 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="site-dim text-[13.5px] transition-colors hover:text-[color:var(--ink)]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="site-rule">
        <p className="site-wrap site-faint py-5 text-[12.5px]" style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}>
          © {new Date().getFullYear()} EA Trade Link
        </p>
      </div>
    </footer>
  )
}
