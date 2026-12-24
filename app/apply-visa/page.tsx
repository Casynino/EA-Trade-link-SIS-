import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { PublicShell, PublicPageHeader, PublicEmpty } from "@/components/public/public-shell"

export const dynamic = "force-dynamic"
export const metadata = { title: "Business visa" }

const WE_DO = [
  "Invitation letter",
  "Checking your documents",
  "Sending the application to the embassy",
  "Follow-up until you have your visa",
]

export default async function ApplyVisaPage() {
  const session = await auth()

  const visaOpps = await db.opportunity.findMany({
    where: { isActive: true, type: "BUSINESS_VISA" },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    select: { id: true, title: true, organization: true, location: true, isFeatured: true, description: true },
  })

  // A signed-in person goes straight to the form; anyone else makes an account first
  const applyHref = (id: string) => (session?.user ? `/apply/${id}` : `/start?redirect=/apply/${id}`)

  return (
    <PublicShell>
      <PublicPageHeader
        title="Business visa"
        description="For business travel to China. We prepare your documents, arrange the invitation letter and send your application to the embassy."
      />

      <section className="site-wrap">
        {visaOpps.length === 0 ? (
          <PublicEmpty title="No visa service is open right now" text="Write to us on WhatsApp and we help you directly." />
        ) : (
          <ul className="site-rule max-w-3xl">
            {visaOpps.map((v) => (
              <li key={v.id} className="site-line">
                <Link href={applyHref(v.id)} className="group flex items-center justify-between gap-6 py-6">
                  <span className="min-w-0">
                    <span className="site-h2 block transition-colors group-hover:text-[color:var(--gold)]">{v.title}</span>
                    <span className="site-dim mt-1 block text-[14px]">{[v.organization, v.location].filter(Boolean).join(" · ")}</span>
                    {v.description && (
                      <span className="site-dim mt-3 line-clamp-3 block max-w-xl text-[15px] leading-relaxed">{v.description}</span>
                    )}
                    <span className="site-gold mt-4 block text-[14.5px] font-medium">Start the application</span>
                  </span>
                  <ArrowRight className="site-gold h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="site-wrap pt-12">
        <h2 className="site-h2">
          What we do for you<span className="site-dot">.</span>
        </h2>
        <ol className="mt-4 max-w-2xl">
          {WE_DO.map((p, i) => (
            <li key={p} className="site-line flex gap-4 py-3.5 text-[15px] leading-relaxed">
              <span className="site-gold w-5 shrink-0 font-semibold tabular-nums">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </section>
    </PublicShell>
  )
}
