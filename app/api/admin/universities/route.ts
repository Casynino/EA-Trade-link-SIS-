import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireAdminApi } from "@/lib/role-guard"

export const dynamic = "force-dynamic"

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
}

/** Appends -2, -3 … until the slug is free. */
async function uniqueSlug(base: string, ignoreId?: string): Promise<string> {
  let slug = base || "university"
  let n = 1
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const clash = await db.university.findUnique({ where: { slug }, select: { id: true } })
    if (!clash || clash.id === ignoreId) return slug
    n += 1
    slug = `${base}-${n}`
  }
}

export async function GET() {
  const admin = await requireAdminApi()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const universities = await db.university.findMany({
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    include: { _count: { select: { opportunities: true } } },
  })
  return NextResponse.json(universities)
}

export async function POST(req: Request) {
  const admin = await requireAdminApi()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 })

  const name = String(body.name ?? "").trim()
  const city = String(body.city ?? "").trim()
  if (!name || !city) {
    return NextResponse.json({ error: "Name and city are required" }, { status: 400 })
  }

  const existing = await db.university.findFirst({ where: { name } })
  if (existing) {
    return NextResponse.json(
      { error: "A university with that name already exists" },
      { status: 409 }
    )
  }

  const uni = await db.university.create({
    data: {
      slug: await uniqueSlug(slugify(name)),
      name,
      city,
      country: String(body.country ?? "").trim() || "China",
      chineseName: body.chineseName?.trim() || null,
      province: body.province?.trim() || null,
      about: body.about?.trim() || null,
      logoUrl: body.logoUrl?.trim() || null,
      coverUrl: body.coverUrl?.trim() || null,
      website: body.website?.trim() || null,
      foundedYear: body.foundedYear ? Number(body.foundedYear) : null,
      ranking: body.ranking ? Number(body.ranking) : null,
      studentCount: body.studentCount ? Number(body.studentCount) : null,
      isFeatured: Boolean(body.isFeatured),
      isActive: body.isActive === undefined ? true : Boolean(body.isActive),
    },
  })

  return NextResponse.json(uni, { status: 201 })
}
