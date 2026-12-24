"use client"

import { useState } from "react"
import Link from "next/link"
import { useToast } from "@/components/ui/use-toast"
import { parseDocs, parseFields, getTypeNote, type AppField, type RequiredDoc } from "@/lib/application-engine"
import { FIRST_STEP_DOCS } from "@/lib/study-process"
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react"
import { Agree, StepHead, TextField, UploadRow, formArea, formField, formLabel } from "@/components/public/form"

const STEPS = 4

// ── After sending ────────────────────────────────────────────────────────────
function SuccessScreen({ appId, oppTitle, oppType }: { appId: string; oppTitle: string; oppType: string }) {
  return (
    <div className="site-wrap pb-10 pt-12 sm:pt-16">
      <Check className="site-gold h-7 w-7" />
      <h1 className="site-h1 mt-4">
        Application sent<span className="site-dot">.</span>
      </h1>
      <p className="site-dim mt-3 max-w-md text-[15.5px] leading-relaxed">
        We have received your application{oppTitle ? ` for ${oppTitle}` : ""}. Our team is checking it now.
      </p>
      <dl className="site-rule mt-8 max-w-md">
        <div className="site-line flex items-baseline justify-between gap-6 py-3 text-[15px]">
          <dt className="site-dim">Application number</dt>
          <dd className="font-medium">{appId.slice(0, 16)}…</dd>
        </div>
        <div className="site-line flex items-baseline justify-between gap-6 py-3 text-[15px]">
          <dt className="site-dim">We reply in</dt>
          <dd className="font-medium">{oppType === "BUSINESS_VISA" ? "48–72 hours" : "3–5 days"}</dd>
        </div>
      </dl>
      <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
        <Link href={`/dashboard/applications/${appId}`} className="site-btn">
          Track my application
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/dashboard" className="site-link">
          Go to my dashboard
        </Link>
      </div>
    </div>
  )
}

interface CoreForm {
  fullName: string; phone: string; nationality: string
  dateOfBirth: string; coverLetter: string
  termsAccepted: boolean; docsConfirmed: boolean
}

const EMPTY_CORE: CoreForm = {
  fullName: "", phone: "", nationality: "Tanzania", dateOfBirth: "",
  coverLetter: "", termsAccepted: false, docsConfirmed: false,
}

export function ApplyForm({
  opportunity, userId, userName, userPhone,
}: {
  opportunity: any; userId: string; userName?: string; userPhone?: string
}) {
  const { toast } = useToast()

  const appFields: AppField[]       = parseFields(opportunity.applicationFields, opportunity.type)
  // Study programmes follow EA's process: only the certificate and results
  // are sent now. The full list comes after the pre-admission.
  const isStudy = opportunity.type === "SCHOLARSHIP"
  const requiredDocs: RequiredDoc[] = isStudy ? FIRST_STEP_DOCS : parseDocs(opportunity.requiredDocuments, opportunity.type)
  const typeNote: string | null     = getTypeNote(opportunity.type)

  const [step, setStep]           = useState(1)
  const [loading, setLoading]     = useState(false)
  const [submitted, setSubmitted] = useState<{ id: string } | null>(null)

  const [core, setCore] = useState<CoreForm>({ ...EMPTY_CORE, fullName: userName ?? "", phone: userPhone ?? "" })
  const [dynValues, setDynValues] = useState<Record<string, string>>({})

  // Uploaded files per document slot
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, { url: string; name: string } | null>>({})
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null)

  function setC<K extends keyof CoreForm>(k: K, v: CoreForm[K]) { setCore((p) => ({ ...p, [k]: v })) }
  function setDyn(id: string, v: string) { setDynValues((p) => ({ ...p, [id]: v })) }

  const requiredDocCount = requiredDocs.filter(d => d.required).length
  const uploadedRequiredCount = requiredDocs.filter(d => d.required && uploadedFiles[d.id]).length

  function canAdvance(): boolean {
    if (step === 1) return !!core.fullName && !!core.phone && !!core.nationality
    if (step === 2) return appFields.filter((f) => f.required).every((f) => !!(dynValues[f.id] ?? "").trim())
    if (step === 3) return core.docsConfirmed && (requiredDocCount === 0 || uploadedRequiredCount >= requiredDocCount)
    if (step === 4) return (isStudy || !!core.coverLetter.trim()) && core.termsAccepted
    return true
  }

  async function submit() {
    setLoading(true)
    try {
      // Build a structured academic background string from Step 2 fields.
      // For SCHOLARSHIP: "degreeLevel" maps to the student's CURRENT qualification
      // (not the program they want — that's already defined by the opportunity).
      const isScholarship = opportunity.type === "SCHOLARSHIP"
      const academicLines = appFields
        .filter((f) => !["degreeLevel", "fieldOfStudy", "gpa", "languages"].includes(f.id))
        .filter((f) => (dynValues[f.id] ?? "").trim())
        .map((f) => `${f.label}: ${dynValues[f.id]}`)
        .join("\n")

      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunityId: opportunity.id,
          coverLetter:   core.coverLetter,
          // For scholarships: currentLevel = student's existing qualification
          degreeLevel: isScholarship
            ? dynValues.currentLevel || undefined
            : dynValues.degreeLevel || undefined,
          // fieldOfStudy is NOT sent for scholarships (it belongs to the opportunity, not the student)
          fieldOfStudy: isScholarship ? undefined : dynValues.fieldOfStudy || undefined,
          // gpa stored as text inside experience for scholarships; as float for other types
          gpa: !isScholarship && dynValues.gpa ? parseFloat(dynValues.gpa) : undefined,
          // academic background details concatenated
          experience: academicLines || undefined,
          languages:  dynValues.languages || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? "Submission failed")

      // Attach uploaded files to the application.
      // `type` carries this opportunity's own document slot id so admin views can
      // group/filter reliably; the label stays in the file name for readability.
      const docsToSave = Object.entries(uploadedFiles)
        .filter(([, v]) => v !== null)
        .map(([slotId, v]) => {
          const docDef = requiredDocs.find(d => d.id === slotId)
          return { url: v!.url, name: v!.name, type: slotId, label: docDef?.label ?? slotId }
        })

      if (docsToSave.length > 0) {
        // Must not fail silently — otherwise the applicant sees a success screen
        // for an application that has none of their documents attached.
        const docRes = await fetch(`/api/applications/${data.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documents: docsToSave }),
        })
        if (!docRes.ok) {
          throw new Error(
            "Your application was created, but the documents could not be attached. " +
            "Please open it from your dashboard and upload them again.",
          )
        }
      }

      setSubmitted({ id: data.id })
    } catch (err: any) {
      toast({ title: "Submission failed", description: err.message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return <SuccessScreen appId={submitted.id} oppTitle={opportunity.title} oppType={opportunity.type} />
  }

  const school: string = opportunity.organization ?? ""
  const titles = [
    { title: "About you", hint: "Your name and how we reach you." },
    isStudy
      ? { title: "Your education", hint: "Tell us what you have studied so far. The programme itself is already chosen." }
      : { title: "Details", hint: "What we need to know for this one." },
    isStudy
      ? { title: "Certificate and results", hint: "This is all we need to start. We check them, confirm your school and send your pre-admission. The other documents come after that." }
      : { title: "Documents", hint: "Send the documents below. The ones not marked optional are needed before you can send." },
    { title: "Check and send", hint: "A last look before your application goes to our team." },
  ]

  async function upload(docId: string, file: File) {
    setUploadingSlot(docId)
    try {
      const form = new FormData()
      form.append("file", file)
      const res = await fetch("/api/upload", { method: "POST", body: form })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Upload failed")
      setUploadedFiles((prev) => ({ ...prev, [docId]: { url: json.url, name: json.name } }))
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" })
    } finally {
      setUploadingSlot(null)
    }
  }

  return (
    <div className="site-wrap site-form pb-6 pt-8 sm:pt-12">
      <div className="max-w-xl">
        <Link
          href={`/opportunities/${opportunity.id}`}
          className="site-dim inline-flex min-h-9 items-center gap-1.5 text-[13.5px] transition-colors hover:text-[color:var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
        <p className="site-gold mt-5 text-[13.5px] font-medium">Application</p>
        <h1 className="mt-1 text-[1.35rem] font-semibold leading-snug">{opportunity.title}</h1>
        {school && <p className="site-dim mt-1 text-[14.5px]">{[school, opportunity.location].filter(Boolean).join(" · ")}</p>}

        <div className="mt-9">
          <StepHead step={step} total={STEPS} title={titles[step - 1].title} hint={titles[step - 1].hint} />
        </div>

        <div className="mt-8">
          {/* ── STEP 1: about the person ── */}
          {step === 1 && (
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <TextField label="Full name" required value={core.fullName} onChange={(v) => setC("fullName", v)} placeholder="Amina Hassan" />
              <TextField label="Phone number" required value={core.phone} onChange={(v) => setC("phone", v)} placeholder="+255 712 345 678" type="tel" />
              <TextField label="Nationality" required value={core.nationality} onChange={(v) => setC("nationality", v)} placeholder="Tanzania" />
              <TextField label="Date of birth" type="date" value={core.dateOfBirth} onChange={(v) => setC("dateOfBirth", v)} />
            </div>
          )}

          {/* ── STEP 2: education / what this opportunity asks ── */}
          {step === 2 && (
            <div>
              {typeNote && <p className="site-dim mb-6 max-w-md text-[14.5px] leading-relaxed">{typeNote}</p>}
              {appFields.length === 0 ? (
                <p className="site-dim text-[15px]">Nothing more is needed here. Continue to the next step.</p>
              ) : (
                <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  {appFields.map((field) => {
                    const wide = field.type === "textarea" || field.fullWidth
                    const value = dynValues[field.id] ?? ""
                    return (
                      <label key={field.id} className={`block ${wide ? "sm:col-span-2" : ""}`}>
                        <span className={formLabel}>
                          {field.label}
                          {!field.required && <span className="site-faint font-normal"> (optional)</span>}
                        </span>
                        {field.type === "textarea" ? (
                          <textarea value={value} onChange={(e) => setDyn(field.id, e.target.value)} rows={4} placeholder={field.placeholder} className={formArea} />
                        ) : field.type === "select" && field.options ? (
                          <select value={value} onChange={(e) => setDyn(field.id, e.target.value)} className={`${formField} appearance-none`}>
                            <option value="" style={{ background: "#0b1026" }}>Choose</option>
                            {field.options.map((o) => (
                              <option key={o} value={o} style={{ background: "#0b1026" }}>{o}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type}
                            value={value}
                            onChange={(e) => setDyn(field.id, e.target.value)}
                            placeholder={field.placeholder}
                            className={formField}
                            style={field.type === "date" ? { colorScheme: "dark" } : undefined}
                          />
                        )}
                        {field.note && <span className="site-dim mt-1.5 block text-[13px] leading-snug">{field.note}</span>}
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── STEP 3: documents ── */}
          {step === 3 && (
            <div>
              <div className="site-rule">
                {requiredDocs.map((doc) => (
                  <UploadRow
                    key={doc.id}
                    id={`doc-upload-${doc.id}`}
                    label={doc.label}
                    required={doc.required}
                    fileName={uploadedFiles[doc.id]?.name}
                    busy={uploadingSlot === doc.id}
                    onPick={(file) => upload(doc.id, file)}
                    onClear={() => setUploadedFiles((prev) => ({ ...prev, [doc.id]: null }))}
                  />
                ))}
              </div>
              {requiredDocCount > 0 && (
                <p className="site-dim mt-3 text-[13.5px]">
                  {uploadedRequiredCount} of {requiredDocCount} needed {requiredDocCount === 1 ? "document" : "documents"} sent
                </p>
              )}
              <div className="mt-7">
                <Agree checked={core.docsConfirmed} onChange={(v) => setC("docsConfirmed", v)}>
                  I confirm the documents I have sent are real and belong to me. False documents mean the application is rejected.
                </Agree>
              </div>
            </div>
          )}

          {/* ── STEP 4: check and send ── */}
          {step === 4 && (
            <div>
              <dl className="site-rule">
                <ReviewRow label="Applying for" value={opportunity.title} />
                {school && <ReviewRow label={isStudy ? "School" : "With"} value={school} />}
                <ReviewRow label="Full name" value={core.fullName} />
                <ReviewRow label="Phone" value={core.phone} />
                <ReviewRow label="Nationality" value={core.nationality} />
                {appFields.map((f) => {
                  const val = dynValues[f.id]
                  if (!val || val.length > 100) return null
                  return <ReviewRow key={f.id} label={f.label} value={val} />
                })}
              </dl>

              <label className="mt-8 block">
                <span className={formLabel}>
                  {isStudy ? "Anything you want us to know" : "Why are you interested?"}
                  {isStudy && <span className="site-faint font-normal"> (optional)</span>}
                </span>
                <span className="site-dim mt-1 block text-[13px] leading-snug">
                  {isStudy
                    ? "For example a second choice of course, or the month you want to start."
                    : "Tell us your interest in this and what you hope to get from it."}
                </span>
                <textarea
                  value={core.coverLetter}
                  onChange={(e) => setC("coverLetter", e.target.value)}
                  rows={isStudy ? 3 : 6}
                  required={!isStudy}
                  placeholder={isStudy ? "" : "Two or three sentences are enough"}
                  className={formArea}
                />
              </label>

              <p className="site-dim mt-7 max-w-md text-[14.5px] leading-relaxed">
                After you send it, our team checks your application and replies within a few days. No fees at this
                stage: you pay only after your application is approved.
              </p>

              <div className="mt-6">
                <Agree checked={core.termsAccepted} onChange={(v) => setC("termsAccepted", v)}>
                  I agree to EA Trade Link&apos;s terms and conditions. All the information I have given is correct and all documents are real.
                </Agree>
              </div>
            </div>
          )}
        </div>

        {/* Back and forward */}
        <div className="mt-10 flex items-center justify-between gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="site-dim inline-flex min-h-11 items-center gap-2 text-[15px] transition-colors hover:text-[color:var(--ink)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          ) : (
            <span />
          )}
          {step < STEPS ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canAdvance()} className="site-btn min-w-[9.5rem] disabled:opacity-40">
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={!canAdvance() || loading} className="site-btn min-w-[11rem] disabled:opacity-40">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending
                </>
              ) : (
                <>
                  Send application
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="site-line flex items-baseline justify-between gap-6 py-3 text-[15px]">
      <dt className="site-dim shrink-0">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}
