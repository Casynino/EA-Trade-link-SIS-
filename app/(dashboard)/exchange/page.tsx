import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { ExchangeDesk } from "@/components/exchange/exchange-desk"

export const dynamic = "force-dynamic"

/** Money exchange for a signed-in customer: today's rate, a request form, and their own requests. */
export default async function ExchangePage() {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) redirect("/login")

  const [rate, me, mine] = await Promise.all([
    db.exchangeRate.findFirst({ orderBy: { updatedAt: "desc" }, select: { rmbToTzs: true, tzsToRmb: true, updatedAt: true } }),
    db.user.findUnique({ where: { id: userId }, select: { name: true, email: true, phone: true } }),
    db.exchangeRequest.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, status: true, direction: true, amount: true, currency: true, convertedAmount: true, payoutMethod: true, purpose: true, createdAt: true },
    }),
  ])

  return (
    <ExchangeDesk
      rate={rate ? { rmbToTzs: rate.rmbToTzs, tzsToRmb: rate.tzsToRmb, updatedAt: rate.updatedAt.toISOString() } : null}
      me={{ name: me?.name ?? "", email: me?.email ?? "", phone: me?.phone ?? "" }}
      mine={mine.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
    />
  )
}
