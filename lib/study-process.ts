/**
 * The one process every student going to China follows with EA Trade Link,
 * whatever the level and whether it is a scholarship or self-funded
 * (business rule set by Nino on 2026-12-24):
 *
 *   1. RESULTS        The student sends only a certificate and results.
 *   2. PRE_ADMISSION  We match a school and issue a pre-admission. Only now
 *                     the full document list shows. The student completes it
 *                     and pays the first 4,000 RMB registration fee.
 *   3. SCHOOL         We apply to the school. Waiting for the JW form and the
 *                     admission papers.
 *   4. ADMISSION      Papers are in. The student pays the second 4,000 RMB
 *                     registration fee, the 200 USD facilitation fee and the
 *                     200 USD visa fee.
 *   5. VISA           Visa done.
 *
 * The stage is read from the application's existing status, so no status was
 * renamed and other kinds of application are untouched.
 */

export type StudyStageKey = "RESULTS" | "PRE_ADMISSION" | "SCHOOL" | "ADMISSION" | "VISA"
export type FeeStage = "PRE_ADMISSION" | "ADMISSION"

export const STUDY_STAGES: {
  key: StudyStageKey
  status: string        // the status an admin sets to enter this stage
  statuses: string[]    // every status that counts as being in this stage
  label: string
  desc: string
  adminLabel: string
}[] = [
  {
    key: "RESULTS",
    status: "UNDER_REVIEW",
    statuses: ["SUBMITTED", "INTERESTED", "UNDER_REVIEW", "SHORTLISTED", "MATCHED"],
    label: "Results sent",
    desc: "We check your certificate and results and find the school for you.",
    adminLabel: "Checking results",
  },
  {
    key: "PRE_ADMISSION",
    status: "DOCUMENTS_REQUIRED",
    statuses: ["DOCUMENTS_REQUIRED", "PAYMENT_PENDING"],
    label: "Pre-admission",
    desc: "Your school is confirmed. Complete your documents and pay the first registration fee.",
    adminLabel: "Pre-admission issued",
  },
  {
    key: "SCHOOL",
    status: "PROCESSING",
    statuses: ["PROCESSING", "PAYMENT_COMPLETED"],
    label: "Applied to the school",
    desc: "We have applied for you. We are waiting for the JW form and your admission papers.",
    adminLabel: "Applied to school, waiting for JW",
  },
  {
    key: "ADMISSION",
    status: "ACCEPTED",
    statuses: ["ACCEPTED", "APPROVED"],
    label: "Admission papers",
    desc: "Your JW form and admission papers are here. Pay the remaining fees to start your visa.",
    adminLabel: "JW and admission papers arrived",
  },
  {
    key: "VISA",
    status: "COMPLETED",
    statuses: ["COMPLETED"],
    label: "Visa",
    desc: "Your visa is done. You are ready to travel.",
    adminLabel: "Visa done",
  },
]

/** Index of the stage a status belongs to; 0 when the status is not known. */
export function studyStageIndex(status: string): number {
  const i = STUDY_STAGES.findIndex((s) => s.statuses.includes(status))
  return i < 0 ? 0 : i
}

/** The full document list is only shown once the pre-admission is issued. */
export function requirementsUnlocked(status: string): boolean {
  return studyStageIndex(status) >= 1 && !["REJECTED", "CANCELLED"].includes(status)
}

/** Which applications follow this process. */
export function followsStudyProcess(modelType: string, opportunityType?: string | null): boolean {
  return modelType === "study" || (modelType === "application" && opportunityType === "SCHOLARSHIP")
}

// ── Fees ─────────────────────────────────────────────────────────────────────
// The amounts are the same for every student. They live here, on the server,
// and are copied onto the application as fee lines when a stage is reached.

export const STAGE_FEES: Record<FeeStage, { code: string; label: string; amount: number; currency: "RMB" | "USD" }[]> = {
  PRE_ADMISSION: [
    { code: "REGISTRATION_1", label: "Registration fee, first payment", amount: 4000, currency: "RMB" },
  ],
  ADMISSION: [
    { code: "REGISTRATION_2", label: "Registration fee, second payment", amount: 4000, currency: "RMB" },
    { code: "FACILITATION", label: "Facilitation fee", amount: 200, currency: "USD" },
    { code: "VISA", label: "Visa fee", amount: 200, currency: "USD" },
  ],
}

export const FEE_STAGE_LABEL: Record<FeeStage, string> = {
  PRE_ADMISSION: "After pre-admission",
  ADMISSION: "When your JW and admission papers arrive",
}

/** The fee stage that opens when an admin moves an application to a status. */
export function feeStageForStatus(status: string): FeeStage | null {
  if (STUDY_STAGES[1].statuses.includes(status)) return "PRE_ADMISSION"
  if (STUDY_STAGES[3].statuses.includes(status)) return "ADMISSION"
  return null
}

// ── Documents ────────────────────────────────────────────────────────────────

/** All a student sends to start. Nothing else is asked for at this point. */
export const FIRST_STEP_DOCS = [
  { id: "certificate", label: "Certificate (your highest one)", required: true },
  { id: "transcript", label: "Results / transcript", required: true },
]

export type StudyDoc = { id: string; label: string; required: boolean; hint?: string }

/** Bachelor list, as supplied by Nino on 2026-12-24. Also the fallback. */
const BACHELOR_DOCS: StudyDoc[] = [
  { id: "passport", label: "Passport", required: true },
  { id: "certificate", label: "High school certificate", required: true },
  { id: "transcript", label: "High school transcript", required: true },
  { id: "study-plan", label: "Study plan", required: true },
  { id: "recommendation", label: "One recommendation letter", required: true },
  { id: "english", label: "English proficiency certificate (IELTS / TOEFL / Duolingo)", required: true },
  { id: "medical", label: "Medical check form", required: true },
  { id: "non-criminal", label: "Non-criminal certificate", required: true },
  { id: "bank-statement", label: "Bank statement", required: true },
  { id: "passport-photo", label: "Passport-size photo", required: true },
  { id: "application-form", label: "Application form", required: true },
  { id: "intro-video", label: "One-minute self-introduction video", required: true },
  { id: "id-photo", label: "ID photo", required: true },
]

// Master and PhD lists are the ones the old application wizard asked for.
const POSTGRAD_SHARED: StudyDoc[] = [
  { id: "passport", label: "Passport (at least 12 months valid)", required: true },
  { id: "medical", label: "Physical examination form", required: true },
  { id: "non-criminal", label: "Non-criminal record certificate", required: true },
  { id: "bank-statement", label: "Bank statement (at least 50,000 RMB or equal)", required: true },
  { id: "passport-photo", label: "Passport-size photo", required: true },
  { id: "intro-video", label: "Self-introduction video", required: true },
  { id: "esignature", label: "E-signature (photo of your signed paper)", required: true },
  { id: "english", label: "English proficiency certificate", required: false },
  { id: "personal-statement", label: "Personal statement (about 600 words)", required: true },
  { id: "commitment", label: "Letter of commitment", required: true },
]
const MASTER_DOCS: StudyDoc[] = [
  { id: "application-form", label: "Application form for international Master students", required: true },
  { id: "certificate", label: "Bachelor degree certificate", required: true },
  { id: "transcript", label: "Bachelor transcript", required: true },
  ...POSTGRAD_SHARED,
  { id: "recommendation-1", label: "Recommendation letter 1 (undergraduate supervisor)", required: true },
  { id: "recommendation-2", label: "Recommendation letter 2 (lecturer)", required: true },
]
const PHD_DOCS: StudyDoc[] = [
  { id: "application-form", label: "Application form for international PhD students", required: true },
  { id: "certificate", label: "Master degree certificate", required: true },
  { id: "transcript", label: "Master transcript", required: true },
  ...POSTGRAD_SHARED,
  { id: "recommendation-1", label: "Recommendation letter 1 (Master supervisor)", required: true },
  { id: "recommendation-2", label: "Recommendation letter 2 (lecturer)", required: true },
]
const SHORT_DOCS: StudyDoc[] = [
  { id: "passport", label: "Passport (at least 6 months valid)", required: true },
  { id: "passport-photo", label: "Passport-size photo", required: true },
  { id: "certificate", label: "Highest certificate", required: true },
  { id: "bank-statement", label: "Bank statement", required: false },
]

function levelDocs(degreeLevel?: string | null): StudyDoc[] {
  const level = (degreeLevel ?? "").toUpperCase()
  if (level.startsWith("MASTER")) return MASTER_DOCS
  if (level === "PHD" || level.startsWith("DOCTOR")) return PHD_DOCS
  if (level === "LANGUAGE" || level === "CERTIFICATE" || level === "SHORT") return SHORT_DOCS
  return BACHELOR_DOCS
}

/** Reads a saved list of documents ({id,label,required,hint|memo}); empty when there is none. */
function readDocList(json?: string | null): StudyDoc[] {
  try {
    const list = JSON.parse(json || "[]")
    if (!Array.isArray(list)) return []
    return list
      .filter((d: any) => d && typeof d.label === "string" && d.label.trim())
      .map((d: any, i: number) => {
        const hint = typeof d.hint === "string" && d.hint.trim() ? d.hint.trim() : typeof d.memo === "string" && d.memo.trim() ? d.memo.trim() : undefined
        return { id: String(d.id ?? d.key ?? `doc-${i + 1}`), label: d.label.trim(), required: d.required !== false, hint }
      })
  } catch {
    return []
  }
}

/** Where the list a student sees comes from. */
export type RequirementSource = "custom" | "programme" | "standard"

/**
 * What the student must complete after pre-admission. The list the admin set
 * for this student wins; then the programme's own list; otherwise the standard
 * list for the level. The registration fee is not on this list: it is always asked.
 */
export function requirementsFor(customJson?: string | null, programmeDocsJson?: string | null, degreeLevel?: string | null): { docs: StudyDoc[]; source: RequirementSource } {
  const custom = readDocList(customJson)
  if (custom.length > 0) return { docs: custom, source: "custom" }
  const own = readDocList(programmeDocsJson)
  if (own.length > 0) return { docs: own, source: "programme" }
  return { docs: levelDocs(degreeLevel), source: "standard" }
}

export function documentsAfterPreAdmission(programmeDocsJson?: string | null, degreeLevel?: string | null, customJson?: string | null): StudyDoc[] {
  return requirementsFor(customJson, programmeDocsJson, degreeLevel).docs
}
