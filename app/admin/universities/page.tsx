import Link from "next/link"
import Image from "next/image"
import { Plus, MapPin, Pencil, ExternalLink } from "lucide-react"
import { requireRole } from "@/lib/role-guard"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export default async function AdminUniversitiesPage() {
  await requireRole([]) // no account type is allowed in: admins only

  const universities = await db.university.findMany({
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    include: { _count: { select: { opportunities: true } } },
  })

  return (
    <div className="ea-page space-y-6">
      <div className="ea-page-header">
        <div>
          <p className="ea-section-tag">Admin · Study</p>
          <h1 className="ea-page-title">Universities</h1>
          <p className="ea-page-sub">
            {universities.length} {universities.length === 1 ? "school" : "schools"} · each one gets its own public page listing its programmes
          </p>
        </div>
        <Link
          href="/admin/universities/new"
          className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold"
          style={{ background: "#D4AF37", color: "#05091a" }}
        >
          <Plus className="h-4 w-4" />
          Add university
        </Link>
      </div>

      {universities.length === 0 ? (
        <div className="ea-card p-10 text-center">
          <h2 className="text-[15px] font-bold text-white">No universities yet</h2>
          <p className="mx-auto mt-2 max-w-md text-[13px] text-muted-foreground">
            Add the schools you place students in. Then attach each programme to its
            school from the programme form, and it will appear on the school page.
          </p>
          <Link
            href="/admin/universities/new"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-semibold"
            style={{ background: "#D4AF37", color: "#05091a" }}
          >
            <Plus className="h-4 w-4" />
            Add the first university
          </Link>
        </div>
      ) : (
        <div className="ea-card divide-y divide-white/[0.06] overflow-hidden">
          {universities.map((u) => (
            <div key={u.id} className="flex items-center gap-3.5 p-3.5 sm:p-4">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg text-[13px] font-bold"
                style={{ background: u.logoUrl ? "#fff" : "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.55)" }}
              >
                {u.logoUrl ? (
                  <Image src={u.logoUrl} alt="" width={44} height={44} className="h-full w-full object-contain p-1" />
                ) : (
                  u.name.slice(0, 2).toUpperCase()
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-white">
                  {u.name}
                  {!u.isActive && (
                    <span className="ea-badge ea-badge-gray ml-2 align-middle">Hidden</span>
                  )}
                  {u.isFeatured && (
                    <span className="ea-badge ea-badge-amber ml-2 align-middle">Featured</span>
                  )}
                </p>
                <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-muted-foreground">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {u.city}
                  {u.province ? `, ${u.province}` : ""} · {u._count.opportunities}{" "}
                  {u._count.opportunities === 1 ? "programme" : "programmes"}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {u.isActive && (
                  <Link
                    href={`/universities/${u.slug}`}
                    target="_blank"
                    aria-label={`View ${u.name} public page`}
                    title="View public page"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.07] hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href={`/admin/universities/${u.id}/edit`}
                  aria-label={`Edit ${u.name}`}
                  title="Edit"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.07] hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
