import Link from "next/link"
import Image from "next/image"

const TYPE_WORDS: Record<string, string> = {
  JOB: "Job",
  BUSINESS_VISA: "Business visa",
  FACTORY_VISIT: "Factory visit",
  CANTON_FAIR: "Canton Fair",
  TRADE_EXHIBITION: "Trade expo",
  CONFERENCE: "Conference",
  PRODUCT_SOURCING: "Sourcing",
}

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&auto=format&fit=crop&q=80"

export interface ListingCardProps {
  opp: {
    id: string
    type: string
    title: string
    organization: string
    location: string
    imageUrl?: string | null
    salary?: string | null
    eventDates?: string | null
    startDate?: Date | null
    deadline?: Date | null
  }
}

/** Jobs, events, factory visits and visa services: one plain card for all. */
export function ListingCard({ opp }: ListingCardProps) {
  const when =
    opp.eventDates ||
    (opp.startDate
      ? new Date(opp.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      : null)
  const fact = opp.type === "JOB" ? opp.salary : when

  return (
    <Link href={`/opportunities/${opp.id}`} className="group block">
      <div className="site-photo aspect-[4/3]">
        <Image
          src={opp.imageUrl || DEFAULT_IMAGE}
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
      <h3 className="mt-3.5 line-clamp-2 text-[16px] font-semibold leading-snug">{opp.title}</h3>
      <p className="site-dim mt-1 line-clamp-1 text-[13.5px]">{opp.location}</p>
      <p className="mt-1.5 text-[13.5px]">
        <span className="site-faint">{TYPE_WORDS[opp.type] ?? "Opportunity"}</span>
        {fact && <span className="site-gold font-medium"> · {fact}</span>}
      </p>
    </Link>
  )
}
