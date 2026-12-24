import { notFound } from "next/navigation"
import { requireRole } from "@/lib/role-guard"
import { db } from "@/lib/db"
import { UniversityForm } from "../../university-form"

export const dynamic = "force-dynamic"

export default async function EditUniversityPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole([]) // no account type is allowed in: admins only
  const { id } = await params

  const uni = await db.university.findUnique({
    where: { id },
    include: { _count: { select: { opportunities: true } } },
  })
  if (!uni) notFound()

  return (
    <div className="ea-page max-w-3xl">
      <div className="mb-6">
        <p className="ea-section-tag">Admin · Universities</p>
        <h1 className="ea-page-title">{uni.name}</h1>
        <p className="ea-page-sub">
          {uni._count.opportunities} {uni._count.opportunities === 1 ? "programme" : "programmes"} attached
        </p>
      </div>
      <UniversityForm
        programCount={uni._count.opportunities}
        initial={{
          id: uni.id,
          name: uni.name,
          chineseName: uni.chineseName ?? "",
          country: uni.country,
          city: uni.city,
          province: uni.province ?? "",
          about: uni.about ?? "",
          logoUrl: uni.logoUrl ?? "",
          coverUrl: uni.coverUrl ?? "",
          website: uni.website ?? "",
          foundedYear: uni.foundedYear ? String(uni.foundedYear) : "",
          ranking: uni.ranking ? String(uni.ranking) : "",
          studentCount: uni.studentCount ? String(uni.studentCount) : "",
          isFeatured: uni.isFeatured,
          isActive: uni.isActive,
        }}
      />
    </div>
  )
}
