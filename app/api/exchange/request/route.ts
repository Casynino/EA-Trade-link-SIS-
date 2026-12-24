import { db } from "@/lib/db"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import { z } from "zod"
import { METHODS, convert, type Method } from "@/lib/exchange"

const text = (max: number) => z.string().trim().max(max)
const schema = z.object({
  fullName: text(120).min(2),
  phone: text(30).min(9),
  email: z.string().trim().email().max(160),
  direction: z.enum(["RMB_TO_TZS", "TZS_TO_RMB"]),
  amount: z.number().positive().max(1e12),
  purpose: z.enum(["SUPPLIER", "PERSONAL"]),
  supplierName: text(160).optional(),
  payoutMethod: z.enum(["ALIPAY", "WECHAT", "BANK_CN", "MOBILE_MONEY", "BANK_TZ"]),
  payoutName: text(120).min(2),
  payoutAccount: text(80).min(4),
  payoutBank: text(120).optional(),
  notes: text(1000).optional(),
})

export async function POST(req: Request) {
  try {
    const session = await auth()

    // The only UI for this lives behind the dashboard auth guard, so an
    // unauthenticated call is never legitimate. Without this the endpoint
    // accepted anonymous name/phone/email writes with a null userId.
    const userId = session?.user?.id
    if (!userId) {
      return NextResponse.json(
        { error: "Please sign in to submit an exchange request." },
        { status: 401 },
      )
    }

    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: "Please check the form: something is missing or not valid." }, { status: 400 })
    const d = parsed.data

    // The way the money is received must belong to the side it is going to.
    const method = METHODS[d.payoutMethod as Method]
    if (method.for !== d.direction) return NextResponse.json({ error: "Choose how the money should be received." }, { status: 400 })
    if (method.bank && !d.payoutBank) return NextResponse.json({ error: `Add the ${method.bank.toLowerCase()}.` }, { status: 400 })

    // The rate is read here, never taken from the browser.
    const rate = await db.exchangeRate.findFirst({ orderBy: { updatedAt: "desc" } })
    const rateUsed = rate ? (d.direction === "RMB_TO_TZS" ? rate.rmbToTzs : rate.tzsToRmb) : undefined

    const request = await db.exchangeRequest.create({
      data: {
        userId,
        fullName: d.fullName,
        phone: d.phone,
        email: d.email,
        direction: d.direction,
        amount: d.amount,
        currency: d.direction === "RMB_TO_TZS" ? "RMB" : "TZS",
        rateUsed,
        convertedAmount: rate ? convert(d.direction, d.amount, rate) : undefined,
        purpose: d.purpose,
        supplierName: d.purpose === "SUPPLIER" ? d.supplierName || null : null,
        payoutMethod: d.payoutMethod,
        payoutName: d.payoutName,
        payoutAccount: d.payoutAccount,
        payoutBank: method.bank ? d.payoutBank : null,
        notes: d.notes || null,
      },
      select: { id: true, status: true },
    })

    return NextResponse.json(request, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
