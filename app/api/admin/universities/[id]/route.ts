import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireAdminApi } from "@/lib/role-guard"

export const dynamic = "force-dynamic"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminApi()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const existing = await db.university.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 })

  const name = body.name !== undefined ? String(body.name).trim() : existing.name
  const city = body.city !== undefined ? String(body.city).trim() : existing.city
  if (!name || !city) {
    return NextResponse.json({ error: "Name and city are required" }, { status: 400 })
  }

  // The slug is part of a public URL, so it is deliberately not regenerated on
  // rename — an existing link must keep working.
  const uni = await db.university.update({
    where: { id },
    data: {
      name,
      city,
      country:      body.country      !== undefined ? String(body.country).trim() || "China" : undefined,
      chineseName:  body.chineseName  !== undefined ? body.chineseName?.trim()  || null : undefined,
      province:     body.province     !== undefined ? body.province?.trim()     || null : undefined,
      about:        body.about        !== undefined ? body.about?.trim()        || null : undefined,
      logoUrl:      body.logoUrl      !== undefined ? body.logoUrl?.trim()      || null : undefined,
      coverUrl:     body.coverUrl     !== undefined ? body.coverUrl?.trim()     || null : undefined,
      website:      body.website      !== undefined ? body.website?.trim()      || null : undefined,
      foundedYear:  body.foundedYear  !== undefined ? (body.foundedYear  ? Number(body.foundedYear)  : null) : undefined,
      ranking:      body.ranking      !== undefined ? (body.ranking      ? Number(body.ranking)      : null) : undefined,
      studentCount: body.studentCount !== undefined ? (body.studentCount ? Number(body.studentCount) : null) : undefined,
      isFeatured:   body.isFeatured   !== undefined ? Boolean(body.isFeatured) : undefined,
      isActive:     body.isActive     !== undefined ? Boolean(body.isActive)   : undefined,
    },
  })

  return NextResponse.json(uni)
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminApi()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const uni = await db.university.findUnique({
    where: { id },
    include: { _count: { select: { opportunities: true } } },
  })
  if (!uni) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Programmes must never be orphaned silently: hide the school instead of
  // deleting it while anything still points at it.
  if (uni._count.opportunities > 0) {
    await db.university.update({ where: { id }, data: { isActive: false } })
    return NextResponse.json({
      hidden: true,
      message: `${uni.name} has ${uni._count.opportunities} programme(s) attached, so it was hidden from the public site instead of deleted.`,
    })
  }

  await db.university.delete({ where: { id } })
  return NextResponse.json({ deleted: true })
}
