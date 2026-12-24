import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"
import { followsStudyProcess } from "@/lib/study-process"

type Incoming = { url: string; name: string; type: string; label?: string }

// POST /api/applications/[id] — attach uploaded documents to the caller's own
// application (a published-opportunity application or a general study one).
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const userId = session.user.id

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const docs: Incoming[] = (Array.isArray(body.documents) ? body.documents : [])
    .filter((d: any) => d && typeof d.url === "string" && /^https:\/\//.test(d.url) && typeof d.name === "string")
    .slice(0, 40)

  const mime = (name: string) => (name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/*")

  const app = await db.application.findFirst({
    where: { id, userId },
    include: { opportunity: { select: { type: true } } },
  })
  if (app) {
    await db.document.createMany({
      data: docs.map((doc) => ({
        userId,
        applicationId: id,
        fileName: doc.name,
        fileUrl: doc.url,
        // The document slot id — stable, safe to group/filter on.
        documentType: doc.type ?? "OTHER",
        // The human-readable requirement name, shown to admins.
        notes: doc.label ?? null,
        mimeType: mime(doc.name),
      })),
    })

    // Other kinds of application: sending the requested documents puts the
    // case back in review. A study application stays where it is; there the
    // DOCUMENTS_REQUIRED status is the pre-admission stage, and the admin
    // moves it on once the school application has been made.
    if (app.status === "DOCUMENTS_REQUIRED" && !followsStudyProcess("application", app.opportunity.type)) {
      await db.application.update({ where: { id }, data: { status: "UNDER_REVIEW" } })
    }
    return NextResponse.json({ ok: true, count: docs.length })
  }

  const study = await db.studyApplication.findFirst({ where: { id, userId }, select: { id: true } })
  if (!study) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await db.studyDocument.createMany({
    data: docs.map((doc) => ({
      studyApplicationId: id,
      fileName: doc.name,
      fileUrl: doc.url,
      documentType: doc.type ?? "OTHER",
      notes: doc.label ?? null,
      mimeType: mime(doc.name),
    })),
  })
  return NextResponse.json({ ok: true, count: docs.length })
}
