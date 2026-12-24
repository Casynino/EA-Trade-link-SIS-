import { Plane, Calendar, Factory, Search } from "lucide-react"

/**
 * The business side of EA Trade Link. Each service maps to one or more
 * Opportunity types so a service page can list what is actually published.
 */
export const BUSINESS_SERVICES = [
  {
    slug: "visa",
    label: "Business Visa",
    title: "China business visa",
    icon: Plane,
    types: ["BUSINESS_VISA"],
    blurb: "Invitation letter, document check and the full visa application, handled for you.",
    points: [
      "We prepare and verify your invitation letter from the Chinese side",
      "Document checklist reviewed before you pay anything",
      "Application tracked until the visa is in your passport",
    ],
  },
  {
    slug: "events",
    label: "Canton Fair & Expos",
    title: "Trade fairs, expos and conferences",
    icon: Calendar,
    types: ["CANTON_FAIR", "TRADE_EXHIBITION", "CONFERENCE"],
    blurb: "Registration, buyer badge, interpreter and accommodation for the Canton Fair and other trade events.",
    points: [
      "Buyer registration and badge collection arranged in advance",
      "Interpreter and local transport booked around your meeting schedule",
      "Hotel close to the venue, not an hour away",
    ],
  },
  {
    slug: "factory-visits",
    label: "Factory Visits",
    title: "Verified factory visits",
    icon: Factory,
    types: ["FACTORY_VISIT"],
    blurb: "See the factory before you commit — we verify it first and go with you.",
    points: [
      "Factory checked for licence, capacity and export record before the trip",
      "An interpreter who knows the trade terms goes with you",
      "Samples, quotes and terms recorded so nothing is lost in translation",
    ],
  },
  {
    slug: "sourcing",
    label: "Product Sourcing",
    title: "Product sourcing",
    icon: Search,
    types: ["PRODUCT_SOURCING"],
    blurb: "Tell us the product; we find, compare and vet suppliers for you.",
    points: [
      "Several quotes compared on price, MOQ and lead time",
      "Supplier credentials verified before any deposit",
      "Quality check before the goods leave China",
    ],
  },
] as const

export type BusinessService = (typeof BUSINESS_SERVICES)[number]

export const SERVICE_BY_SLUG: Record<string, BusinessService> = Object.fromEntries(
  BUSINESS_SERVICES.map((s) => [s.slug, s])
)
