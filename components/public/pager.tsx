import Link from "next/link"
import { ArrowLeft, ArrowRight } from "lucide-react"

/** Previous / next for a long list. Keeps every filter that is in the address. */
export function Pager({
  path,
  params,
  page,
  pages,
}: {
  path: string
  params: Record<string, string | undefined>
  page: number
  pages: number
}) {
  if (pages <= 1) return null
  const href = (p: number) => {
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") sp.set(k, v)
    if (p > 1) sp.set("page", String(p))
    const qs = sp.toString()
    return qs ? `${path}?${qs}` : path
  }
  return (
    <nav className="mt-8 flex items-center justify-between gap-4" aria-label="Pages">
      {page > 1 ? (
        <Link href={href(page - 1)} className="site-btn-line">
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="site-faint text-[13.5px] tabular-nums">
        Page {page} of {pages.toLocaleString("en-GB")}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className="site-btn-line">
          Next
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}
