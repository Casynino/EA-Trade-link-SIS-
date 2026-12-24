"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import { Agree, StepHead, TextField, UploadRow, formField, formLabel } from "@/components/public/form"

const STEPS = 5

const DEGREE_OPTIONS = [
  { value: "BACHELOR", label: "Bachelor", desc: "First degree, 3 to 4 years" },
  { value: "MASTER",   label: "Masters", desc: "After a first degree, 2 to 3 years" },
  { value: "PHD",      label: "PhD", desc: "Research doctorate" },
  { value: "LANGUAGE", label: "Chinese language", desc: "Mandarin language programmes" },
  { value: "SHORT",    label: "Short programme", desc: "One semester or a summer" },
]

// Dynamic document requirements per degree level
interface DocReq {
  key: string
  label: string
  required: boolean
  hint?: string
}

// Every student starts the same way: certificate and results only. The full
// list (which depends on the programme) is given after the pre-admission; it
// lives in lib/study-process.ts.
function getDocRequirements(_degree: string): DocReq[] {
  return [
    { key: "certificate", label: "Certificate (your highest one)", required: true, hint: "PDF or a clear photo" },
    { key: "transcript",  label: "Results / transcript",           required: true, hint: "PDF or a clear photo" },
  ]
}

const FIELDS = [
  "Medicine & Health Sciences", "Engineering & Technology", "Business & Management",
  "Agriculture & Environmental Sciences", "Arts & Humanities", "Education",
  "Law & Political Science", "Computer Science & IT", "Natural Sciences",
  "Social Sciences", "Architecture & Urban Planning", "Chinese Studies", "Other",
]

// Intakes are generated from the current date so the list never goes stale.
function getIntakes(): string[] {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() // 0-indexed
  const out: string[] = []
  // Candidate intakes: Feb and Sep of this year and the next two years
  for (let y = year; y <= year + 2; y++) {
    for (const [m, label] of [[1, "February"], [8, "September"]] as const) {
      // Skip intakes that have already started (allow ~2 months lead time)
      if (y === year && m < month + 2) continue
      out.push(`${label} ${y}`)
    }
  }
  return out.slice(0, 4)
}

interface DocEntry { key: string; ready: boolean; fileName: string; fileUrl: string; uploading?: boolean }

interface FormData {
  // Step 1
  degreeLevel: string
  // Step 2
  fullName: string; gender: string; dateOfBirth: string; nationality: string
  passportNumber: string; passportExpiry: string; phone: string; contactEmail: string
  homeAddress: string; preferredIntake: string; preferredUniversities: string; intendedMajor: string
  fieldOfStudy: string
  // Step 3
  currentEducation: string; institutionName: string; graduationYear: string
  gpa: string; englishProficiency: string; chineseProficiency: string
  // Step 4 — document checklist
  documents: DocEntry[]
}

const EMPTY: FormData = {
  degreeLevel: "",
  fullName: "", gender: "", dateOfBirth: "", nationality: "",
  passportNumber: "", passportExpiry: "", phone: "", contactEmail: "",
  homeAddress: "", preferredIntake: "", preferredUniversities: "", intendedMajor: "",
  fieldOfStudy: "",
  currentEducation: "", institutionName: "", graduationYear: "",
  gpa: "", englishProficiency: "", chineseProficiency: "",
  documents: [],
}

export function StudyWizard({ userId, userEmail, publishedCount = 0 }: {
  userId: string | null; userEmail: string | null; publishedCount?: number
}) {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormData>({ ...EMPTY, contactEmail: userEmail ?? "" })
  const [certified, setCertified] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState("")

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) => setForm(f => ({ ...f, [k]: v }))

  // When degree changes, reset document checklist
  const setDegree = (deg: string) => {
    const reqs = getDocRequirements(deg)
    const docs: DocEntry[] = reqs.map(r => ({ key: r.key, ready: false, fileName: "", fileUrl: "" }))
    setForm(f => ({ ...f, degreeLevel: deg, documents: docs }))
  }

  // Upload a real file for a document slot via the shared /api/upload route.
  const uploadDoc = async (key: string, file: File) => {
    setForm(f => ({ ...f, documents: f.documents.map(d => d.key === key ? { ...d, uploading: true } : d) }))
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await fetch("/api/upload", { method: "POST", body: fd })
      if (!res.ok) throw new Error("Upload failed")
      const data = await res.json()
      const url = data.url ?? data.fileUrl ?? ""
      setForm(f => ({
        ...f,
        documents: f.documents.map(d => d.key === key
          ? { ...d, ready: true, fileName: file.name, fileUrl: url, uploading: false }
          : d),
      }))
    } catch {
      setError(`Could not upload ${file.name}. Please try again.`)
      setForm(f => ({ ...f, documents: f.documents.map(d => d.key === key ? { ...d, uploading: false } : d) }))
    }
  }

  const canNext = () => {
    if (step === 1) return !!form.degreeLevel
    if (step === 2) return !!form.fullName && !!form.nationality && !!form.phone && !!form.contactEmail && !!form.intendedMajor
    if (step === 3) return !!form.currentEducation
    if (step === 4) return form.documents.length > 0 && form.documents.every(d => !!d.fileUrl) // certificate and results
    if (step === 5) return certified
    return true
  }

  const handleSubmit = async () => {
    if (!certified) return
    // Defence in depth: /apply-to-china already redirects guests to registration
    // before this component ever renders, and the API rejects guests with 401.
    if (!userId) {
      router.push(`/register?type=student&redirect=${encodeURIComponent("/apply-to-china")}`)
      return
    }
    setSubmitting(true)
    setError("")
    try {
      const payload = {
        ...form,
        documentsJson: JSON.stringify(form.documents),
        // Real uploaded files, persisted as StudyDocument rows
        uploadedDocuments: form.documents
          .filter(d => d.fileUrl)
          .map(d => ({ key: d.key, fileName: d.fileName, fileUrl: d.fileUrl })),
        documents: undefined,
      }
      const res = await fetch("/api/study/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(d.error || "Submission failed")
      setSubmitted(true)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) return <SuccessScreen />

  const docReqs = form.degreeLevel ? getDocRequirements(form.degreeLevel) : []
  const str = set as (k: string, v: string) => void
  const titles = [
    { title: "What do you want to study", hint: "Choose the level. You do not need to choose a school: we check your results and match you to a school and a scholarship." },
    { title: "About you", hint: "Fill it in as it is written in your passport." },
    { title: "Your education", hint: "This helps us match you to schools and scholarships you qualify for." },
    { title: "Certificate and results", hint: "That is all we need to find your school and send your pre-admission. The other documents come after that." },
    { title: "Check and send", hint: "A last look before your application goes to our team." },
  ]

  return (
    <div className="site-wrap site-form pb-6 pt-8 sm:pt-12">
      <div className="max-w-xl">
        <p className="site-gold text-[13.5px] font-medium">Study application</p>
        <div className="mt-5">
          <StepHead step={step} total={STEPS} title={titles[step - 1].title} hint={titles[step - 1].hint} />
        </div>

        <div className="mt-8">
          {step === 1 && <Step1 form={form} setDegree={setDegree} publishedCount={publishedCount} />}
          {step === 2 && <Step2 form={form} set={str} />}
          {step === 3 && <Step3 form={form} set={str} />}
          {step === 4 && (
            <Step4
              form={form}
              docReqs={docReqs}
              uploadDoc={uploadDoc}
              clearDoc={(key) =>
                setForm((f) => ({
                  ...f,
                  documents: f.documents.map((d) => (d.key === key ? { ...d, ready: false, fileName: "", fileUrl: "" } : d)),
                }))
              }
            />
          )}
          {step === 5 && <Step5 form={form} docReqs={docReqs} certified={certified} setCertified={setCertified} />}
        </div>

        {error && <p className="mt-5 text-[14.5px] text-red-400">{error}</p>}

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
            <button type="button" disabled={!canNext()} onClick={() => setStep((s) => s + 1)} className="site-btn min-w-[9.5rem] disabled:opacity-40">
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="button" disabled={submitting || !certified} onClick={handleSubmit} className="site-btn min-w-[11rem] disabled:opacity-40">
              {submitting ? "Sending" : "Send application"}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="site-faint mt-8 text-[13px]">Free to apply. We reply within 5 days.</p>
      </div>
    </div>
  )
}

function Select({ label, required, value, onChange, options, empty = "Choose" }: {
  label: string; required?: boolean; value: string; onChange: (v: string) => void; options: string[]; empty?: string
}) {
  return (
    <label className="block">
      <span className={formLabel}>
        {label}
        {!required && <span className="site-faint font-normal"> (optional)</span>}
      </span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${formField} appearance-none`}>
        <option value="" style={{ background: "#0b1026" }}>{empty}</option>
        {options.map((o) => (
          <option key={o} value={o} style={{ background: "#0b1026" }}>{o}</option>
        ))}
      </select>
    </label>
  )
}

const grid = "grid gap-x-8 gap-y-6 sm:grid-cols-2"

// ── Step 1: the level ────────────────────────────────────────────────────────
function Step1({ form, setDegree, publishedCount }: { form: FormData; setDegree: (v: string) => void; publishedCount: number }) {
  return (
    <div>
      <ul className="site-rule">
        {DEGREE_OPTIONS.map((opt) => {
          const on = form.degreeLevel === opt.value
          return (
            <li key={opt.value} className="site-line">
              <button type="button" onClick={() => setDegree(opt.value)} aria-pressed={on} className="flex w-full items-center justify-between gap-4 py-4 text-left">
                <span>
                  <span className={`block text-[16.5px] font-semibold transition-colors ${on ? "site-gold" : ""}`}>{opt.label}</span>
                  <span className="site-dim mt-0.5 block text-[14px]">{opt.desc}</span>
                </span>
                {on && <Check className="site-gold h-5 w-5 shrink-0" />}
              </button>
            </li>
          )
        })}
      </ul>
      {publishedCount > 0 && (
        <p className="site-dim mt-6 text-[14px] leading-relaxed">
          Already know the programme you want?{" "}
          <Link href="/programs" className="site-gold font-medium">
            See the programmes
          </Link>{" "}
          and apply to one directly.
        </p>
      )}
    </div>
  )
}

// ── Step 2: the person ───────────────────────────────────────────────────────
function Step2({ form, set }: { form: FormData; set: (k: string, v: string) => void }) {
  return (
    <div>
      <div className={grid}>
        <TextField label="Full name" required value={form.fullName} onChange={(v) => set("fullName", v)} placeholder="As on your passport" />
        <Select label="Gender" required value={form.gender} onChange={(v) => set("gender", v)} options={["Male", "Female", "Other"]} />
        <TextField label="Date of birth" required value={form.dateOfBirth} onChange={(v) => set("dateOfBirth", v)} type="date" />
        <TextField label="Nationality" required value={form.nationality} onChange={(v) => set("nationality", v)} placeholder="Tanzanian" />
        <TextField label="Passport number" value={form.passportNumber} onChange={(v) => set("passportNumber", v)} />
        <TextField label="Passport expiry date" value={form.passportExpiry} onChange={(v) => set("passportExpiry", v)} type="date" />
        <TextField label="Phone / WhatsApp" required value={form.phone} onChange={(v) => set("phone", v)} placeholder="+255 7XX XXX XXX" type="tel" />
        <TextField label="Email" required value={form.contactEmail} onChange={(v) => set("contactEmail", v)} placeholder="you@email.com" type="email" />
        <div className="sm:col-span-2">
          <TextField label="Home address" value={form.homeAddress} onChange={(v) => set("homeAddress", v)} placeholder="Street, city, country" />
        </div>
      </div>

      <h3 className="mt-10 text-[16.5px] font-semibold">What you want to study</h3>
      <div className={`mt-5 ${grid}`}>
        <Select label="Course area" required value={form.intendedMajor} onChange={(v) => set("intendedMajor", v)} options={FIELDS} />
        <div>
          <span className={formLabel}>When you want to start</span>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {getIntakes().map((i) => {
              const on = form.preferredIntake === i
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("preferredIntake", i)}
                  className={`h-9 border-b text-[15px] transition-colors ${on ? "border-[color:var(--gold)] font-medium text-[color:var(--ink)]" : "border-transparent text-[color:var(--dim)]"}`}
                >
                  {i}
                </button>
              )
            })}
          </div>
        </div>
        <div className="sm:col-span-2">
          <TextField
            label="Schools you prefer"
            value={form.preferredUniversities}
            onChange={(v) => set("preferredUniversities", v)}
            placeholder="Leave empty and we recommend"
          />
        </div>
      </div>
    </div>
  )
}

// ── Step 3: education so far ─────────────────────────────────────────────────
function Step3({ form, set }: { form: FormData; set: (k: string, v: string) => void }) {
  return (
    <div>
      <div className={grid}>
        <div className="sm:col-span-2">
          <Select
            label="Highest level of education"
            required
            value={form.currentEducation}
            onChange={(v) => set("currentEducation", v)}
            options={["Secondary School (O-Level)", "Secondary School (A-Level / Form 6)", "Bachelor's Degree", "Master's Degree", "Professional Certificate / Diploma"]}
          />
        </div>
        <TextField label="School or university" value={form.institutionName} onChange={(v) => set("institutionName", v)} />
        <TextField label="Year you finished" value={form.graduationYear} onChange={(v) => set("graduationYear", v)} placeholder="2023" />
        <TextField label="GPA / results" value={form.gpa} onChange={(v) => set("gpa", v)} placeholder="3.5/4.0 or Division I" />
      </div>

      <h3 className="mt-10 text-[16.5px] font-semibold">Languages</h3>
      <div className={`mt-5 ${grid}`}>
        <Select label="English" value={form.englishProficiency} onChange={(v) => set("englishProficiency", v)}
          options={["Native / Fluent", "IELTS (have certificate)", "TOEFL (have certificate)", "Basic English", "None"]} />
        <Select label="Chinese" value={form.chineseProficiency} onChange={(v) => set("chineseProficiency", v)}
          options={["HSK 1–2 (Basic)", "HSK 3–4 (Intermediate)", "HSK 5–6 (Advanced)", "Learning currently", "None"]} />
      </div>

      {(form.degreeLevel === "MASTER" || form.degreeLevel === "PHD") && (
        <p className="site-dim mt-8 max-w-md text-[14px] leading-relaxed">
          For {form.degreeLevel === "PHD" ? "PhD" : "Masters"} programmes you may also be asked to take a language test and
          to have an online interview with professors.
        </p>
      )}
    </div>
  )
}

// ── Step 4: certificate and results ──────────────────────────────────────────
function Step4({ form, docReqs, uploadDoc, clearDoc }: {
  form: FormData
  docReqs: DocReq[]
  uploadDoc: (key: string, file: File) => Promise<void>
  clearDoc: (key: string) => void
}) {
  const sent = form.documents.filter((d) => d.fileUrl).length
  return (
    <div>
      <div className="site-rule">
        {docReqs.map((req) => {
          const entry = form.documents.find((d) => d.key === req.key)
          return (
            <UploadRow
              key={req.key}
              id={`study-doc-${req.key}`}
              label={req.label}
              required={req.required}
              hint={req.hint}
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.mp4,.mov"
              fileName={entry?.fileUrl ? entry.fileName : null}
              busy={entry?.uploading}
              onPick={(file) => uploadDoc(req.key, file)}
              onClear={() => clearDoc(req.key)}
            />
          )
        })}
      </div>
      <p className="site-dim mt-3 text-[13.5px]">
        {sent} of {docReqs.length} sent
      </p>
    </div>
  )
}

// ── Step 5: check and send ───────────────────────────────────────────────────
function Step5({ form, docReqs, certified, setCertified }: {
  form: FormData; docReqs: DocReq[]; certified: boolean; setCertified: (v: boolean) => void
}) {
  const degree = DEGREE_OPTIONS.find((d) => d.value === form.degreeLevel)
  const sections = [
    {
      title: "Study",
      rows: [
        { label: "Level", value: degree?.label ?? "—" },
        { label: "Course area", value: form.intendedMajor || "—" },
        { label: "Start", value: form.preferredIntake || "—" },
        { label: "Schools you prefer", value: form.preferredUniversities || "Let us recommend" },
      ],
    },
    {
      title: "You",
      rows: [
        { label: "Full name", value: form.fullName },
        { label: "Gender", value: form.gender || "—" },
        { label: "Date of birth", value: form.dateOfBirth || "—" },
        { label: "Nationality", value: form.nationality },
        { label: "Passport number", value: form.passportNumber || "—" },
        { label: "Phone", value: form.phone },
        { label: "Email", value: form.contactEmail },
      ],
    },
    {
      title: "Education",
      rows: [
        { label: "Level", value: form.currentEducation },
        { label: "School", value: form.institutionName || "—" },
        { label: "Year finished", value: form.graduationYear || "—" },
        { label: "GPA / results", value: form.gpa || "—" },
        { label: "English", value: form.englishProficiency || "—" },
        { label: "Chinese", value: form.chineseProficiency || "—" },
      ],
    },
    {
      title: "Documents",
      rows: docReqs.map((req) => {
        const entry = form.documents.find((d) => d.key === req.key)
        return { label: req.label, value: entry?.fileUrl ? "Sent" : "Not sent" }
      }),
    },
  ]

  return (
    <div>
      {sections.map((section, n) => (
        <div key={section.title} className={n ? "mt-8" : ""}>
          <h3 className="text-[16.5px] font-semibold">{section.title}</h3>
          <dl className="site-rule mt-3">
            {section.rows.map((r) => (
              <div key={r.label} className="site-line flex items-baseline justify-between gap-6 py-2.5 text-[15px]">
                <dt className="site-dim shrink-0">{r.label}</dt>
                <dd className="break-words text-right font-medium">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}

      <h3 className="mt-9 text-[16.5px] font-semibold">What happens next</h3>
      <ol className="site-dim mt-3 max-w-md space-y-2 text-[14.5px] leading-relaxed">
        <li>1. Our team checks your application within 5 working days.</li>
        <li>2. We match you to schools and scholarships that fit you.</li>
        <li>3. You get the result and the next steps by email.</li>
        <li>4. If you qualify: a pre-admission, your document list and how to register.</li>
        <li>5. If not: other ways in, such as self-funded or language programmes.</li>
      </ol>

      <div className="mt-8">
        <Agree checked={certified} onChange={setCertified}>
          I confirm that all the information in this application is correct and complete.
        </Agree>
      </div>
    </div>
  )
}

// ── After sending ────────────────────────────────────────────────────────────
function SuccessScreen() {
  return (
    <div className="site-wrap pb-10 pt-12 sm:pt-16">
      <Check className="site-gold h-7 w-7" />
      <h1 className="site-h1 mt-4">
        Application sent<span className="site-dot">.</span>
      </h1>
      <p className="site-dim mt-3 max-w-md text-[15.5px] leading-relaxed">
        We have received your application. We check your certificate and results, find a school for you and reply
        within 5 days by email and WhatsApp.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
        <Link href="/dashboard" className="site-btn">
          Go to my dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/" className="site-link">
          Back to home
        </Link>
      </div>
    </div>
  )
}
