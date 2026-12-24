import { requireRole } from "@/lib/role-guard"
import { UniversityForm, EMPTY_UNIVERSITY } from "../university-form"

export const dynamic = "force-dynamic"

export default async function NewUniversityPage() {
  await requireRole([]) // no account type is allowed in: admins only
  return (
    <div className="ea-page max-w-3xl">
      <div className="mb-6">
        <p className="ea-section-tag">Admin · Universities</p>
        <h1 className="ea-page-title">Add a university</h1>
        <p className="ea-page-sub">Creates the school&apos;s public page. Attach programmes to it afterwards.</p>
      </div>
      <UniversityForm initial={EMPTY_UNIVERSITY} />
    </div>
  )
}
