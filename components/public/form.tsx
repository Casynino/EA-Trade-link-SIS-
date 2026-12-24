import { Check, Loader2 } from "lucide-react"

/**
 * The plain look of every form on the public site (applications, visa): no
 * boxes, one line per field, the same as the sign-in form. Put `site-form`
 * on the form's wrapper so browser autofill keeps the dark look.
 */
export const formLabel = "block text-[13px] font-medium text-[color:var(--dim)]"
/* 16px text: phones do not zoom the page when the field is tapped */
export const formField =
  "h-11 w-full rounded-none border-0 border-b border-white/25 bg-transparent px-0 text-[16px] text-[color:var(--ink)] outline-none transition-colors placeholder:text-white/30 focus:border-[color:var(--gold)]"
export const formArea =
  "mt-2 w-full resize-none rounded-lg border border-white/20 bg-transparent p-3 text-[16px] leading-relaxed text-[color:var(--ink)] outline-none transition-colors placeholder:text-white/30 focus:border-[color:var(--gold)]"

/** Where the person is in a form of several steps: thin bars, the step's name, one quiet sentence. */
export function StepHead({ step, total, title, hint }: { step: number; total: number; title: string; hint?: string }) {
  return (
    <div>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className="h-[3px] flex-1 rounded-full transition-colors"
            style={{ background: i < step ? "var(--gold)" : "var(--line)" }}
          />
        ))}
      </div>
      <p className="site-dim mt-4 text-[13.5px]">
        Step {step} of {total}
      </p>
      <h2 className="site-h2 mt-1">
        {title}
        <span className="site-dot">.</span>
      </h2>
      {hint && <p className="site-dim mt-2 max-w-md text-[15px] leading-relaxed">{hint}</p>}
    </div>
  )
}

export function TextField({
  label, required, value, onChange, type = "text", placeholder, note,
}: {
  label: string; required?: boolean; value: string
  onChange: (v: string) => void; type?: string; placeholder?: string; note?: string
}) {
  return (
    <label className="block">
      <span className={formLabel}>
        {label}
        {!required && <span className="site-faint font-normal"> (optional)</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={formField}
        style={type === "date" ? { colorScheme: "dark" } : undefined}
      />
      {note && <span className="site-dim mt-1.5 block text-[13px] leading-snug">{note}</span>}
    </label>
  )
}

/** A tick box with its sentence. */
export function Agree({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-[18px] w-[18px] shrink-0"
        style={{ accentColor: "var(--gold)" }}
      />
      <span className="site-dim text-[14.5px] leading-relaxed">{children}</span>
    </label>
  )
}

/** One document to send: its name, the chosen file, and the words to choose or remove it. */
export function UploadRow({
  id, label, required, fileName, busy, onPick, onClear, hint, accept = ".pdf,.jpg,.jpeg,.png,.webp",
}: {
  id: string; label: string; required?: boolean; fileName?: string | null; busy?: boolean
  onPick: (file: File) => void; onClear: () => void; hint?: string; accept?: string
}) {
  return (
    <div className="site-line flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[15px] leading-snug">
          {label}
          {!required && <span className="site-faint"> (optional)</span>}
        </p>
        {fileName ? (
          <p className="site-gold mt-1 flex items-center gap-1.5 text-[13.5px]">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{fileName}</span>
          </p>
        ) : (
          <p className="site-dim mt-1 text-[13px]">{hint ?? "PDF or photo, up to 16MB"}</p>
        )}
      </div>
      {fileName ? (
        <button type="button" onClick={onClear} className="site-dim min-h-9 shrink-0 text-[14px] underline-offset-4 hover:underline">
          Remove
        </button>
      ) : (
        <label
          htmlFor={id}
          className={`site-link shrink-0 cursor-pointer text-[14.5px] font-medium ${busy ? "pointer-events-none opacity-60" : ""}`}
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {busy ? "Sending" : "Choose file"}
        </label>
      )}
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onPick(file)
          e.target.value = ""
        }}
      />
    </div>
  )
}
