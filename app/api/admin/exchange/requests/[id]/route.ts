import { db } from "@/lib/db"
import { requireAdminApi } from "@/lib/role-guard"
import { NextResponse } from "next/server"
import { z } from "zod"
import { EXCHANGE_STATUSES } from "@/lib/exchange"

const schema = z.object({
  status: z.enum(EXCHANGE_STATUSES).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
})

/** Admin only: change where a money exchange request stands, or the team's note on it. Amounts and rates are never changed here. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminApi()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 })

  const { id } = await params
  const now = await db.exchangeRequest.findUnique({ where: { id }, select: { status: true } })
  if (!now) return NextResponse.json({ error: "Request not found" }, { status: 404 })
  // A finished or cancelled request stays as it is, so the record of what happened cannot be rewritten.
  if (parsed.data.status && parsed.data.status !== now.status && ["COMPLETED", "CANCELLED"].includes(now.status)) {
    return NextResponse.json({ error: "This request is already closed." }, { status: 409 })
  }

  const saved = await db.exchangeRequest.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status, ...(parsed.data.status === "COMPLETED" && now.status !== "COMPLETED" ? { completedAt: new Date() } : {}) } : {}),
      ...(parsed.data.adminNotes !== undefined ? { adminNotes: parsed.data.adminNotes || null } : {}),
    },
    select: { id: true, status: true, adminNotes: true },
  })
  return NextResponse.json(saved)
}
