import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireAdminApi } from "@/lib/role-guard"

/**
 * Record that a fee line was paid outside the site (bank, cash, WeChat).
 * Admins only. A line that is already paid is never changed, so the record of
 * who took which payment, and when, cannot be overwritten.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminApi()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const feeId = typeof body.feeId === "string" ? body.feeId : ""
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 300) : ""
  if (!feeId) return NextResponse.json({ error: "Which fee?" }, { status: 400 })
  if (!note) return NextResponse.json({ error: "Say how it was paid (for example: cash at office, bank slip number)." }, { status: 400 })

  const fee = await db.applicationFee.findFirst({ where: { id: feeId, applicationId: id } })
  if (!fee) return NextResponse.json({ error: "Fee not found" }, { status: 404 })
  if (fee.status === "PAID") return NextResponse.json({ error: "This fee is already recorded as paid." }, { status: 409 })

  const result = await db.applicationFee.updateMany({
    where: { id: fee.id, status: "DUE" },
    data: { status: "PAID", paidAt: new Date(), paidVia: "manual", markedById: admin.id, note },
  })
  if (result.count === 0) return NextResponse.json({ error: "This fee is already recorded as paid." }, { status: 409 })

  await db.notification
    .create({
      data: {
        userId: fee.userId,
        title: "Payment recorded",
        message: `We have recorded your payment for: ${fee.label} (${fee.amount.toLocaleString("en-US")} ${fee.currency}).`,
        type: "SYSTEM",
        link: `/dashboard/applications/${id}`,
      },
    })
    .catch(() => null)

  return NextResponse.json({ ok: true })
}
