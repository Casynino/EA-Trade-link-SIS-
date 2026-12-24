import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requireAdminApi } from "@/lib/role-guard"
import { followsStudyProcess, requirementsUnlocked } from "@/lib/study-process"

type Line = { id: string; label: string; required: boolean; hint?: string }

/**
 * Set the list of documents one student must complete after pre-admission.
 * Admins only. `items: null` goes back to the programme's own list (or the
 * standard list for the level). The registration fee is never part of this
 * list: it is opened by the process itself and cannot be removed here.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminApi()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))

  let json: string | null = null
  if (body.items !== null) {
    if (!Array.isArray(body.items) || body.items.length === 0) return NextResponse.json({ error: "Add at least one document, or go back to the standard list." }, { status: 400 })
    if (body.items.length > 40) return NextResponse.json({ error: "That is too many lines (40 at most)." }, { status: 400 })
    const seen = new Set<string>()
    const lines: Line[] = []
    for (const raw of body.items) {
      const label = typeof raw?.label === "string" ? raw.label.trim().replace(/\s+/g, " ").slice(0, 160) : ""
      if (label.length < 2) return NextResponse.json({ error: "Every line needs a name." }, { status: 400 })
      const hint = typeof raw?.hint === "string" ? raw.hint.trim().replace(/\s+/g, " ").slice(0, 200) : ""
      // Lines that already exist keep their id, so files the student already uploaded stay matched to them.
      let lineId = typeof raw?.id === "string" && /^[\w-]{1,60}$/.test(raw.id) ? raw.id : ""
      if (!lineId || seen.has(lineId)) {
        let n = lines.length + 1
        do lineId = `extra-${n++}`
        while (seen.has(lineId))
      }
      seen.add(lineId)
      lines.push({ id: lineId, label, required: raw?.required !== false, ...(hint ? { hint } : {}) })
    }
    json = JSON.stringify(lines)
  }

  const application = await db.application.findUnique({ where: { id }, select: { userId: true, status: true, opportunity: { select: { type: true } } } })
  let userId: string, status: string
  if (application) {
    if (!followsStudyProcess("application", application.opportunity.type)) return NextResponse.json({ error: "This is not a study application." }, { status: 400 })
    await db.application.update({ where: { id }, data: { requirementsJson: json } })
    userId = application.userId; status = application.status
  } else {
    const study = await db.studyApplication.findUnique({ where: { id }, select: { userId: true, status: true } })
    if (!study) return NextResponse.json({ error: "Application not found" }, { status: 404 })
    await db.studyApplication.update({ where: { id }, data: { requirementsJson: json } })
    userId = study.userId; status = study.status
  }

  // The student only hears about it once the list is open to them.
  if (requirementsUnlocked(status)) {
    await db.notification
      .create({ data: { userId, title: "Your documents list was updated", message: "Please open your application and check the documents to complete.", type: "SYSTEM", link: `/dashboard/applications/${id}` } })
      .catch(() => null)
  }
  return NextResponse.json({ ok: true })
}
