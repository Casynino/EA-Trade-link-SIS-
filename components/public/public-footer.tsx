import Link from "next/link"
import { Wordmark } from "./public-nav"

const PAGES = [
  { href: "/programs", label: "Programmes" },
  { href: "/universities", label: "Universities" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/business", label: "Business" },
  { href: "/jobs", label: "Jobs" },
  { href: "/apply-to-china", label: "Apply" },
]

const quiet = "site-dim transition-colors hover:text-[color:var(--ink)]"

/** The foot of every public page: the name, one row of pages, one row of ways to reach us. */
export function PublicFooter() {
  return (
    <footer className="site-rule mt-20">
      <div className="site-wrap py-10 md:flex md:items-start md:justify-between md:gap-12">
        <div>
          <Wordmark />
          <p className="site-dim mt-3 max-w-[18rem] text-[14px] leading-relaxed">
            Study abroad and business with China, handled from Tanzania.
          </p>
        </div>

        <div className="mt-8 md:mt-1">
          <nav aria-label="Pages">
            <ul className="flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
              {PAGES.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition-colors hover:text-[color:var(--gold)]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-[14px]">
            <li>
              <a href="https://wa.me/255672037939" target="_blank" rel="noopener noreferrer" className={quiet}>
                WhatsApp
              </a>
            </li>
            <li>
              <a href="mailto:info@eatradelink.com" className={quiet}>
                info@eatradelink.com
              </a>
            </li>
            <li>
              <Link href="/login" className={quiet}>
                Sign in
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <p
        className="site-wrap site-faint pb-5 text-[12.5px]"
        style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
      >
        © {new Date().getFullYear()} EA Trade Link
      </p>
    </footer>
  )
}
