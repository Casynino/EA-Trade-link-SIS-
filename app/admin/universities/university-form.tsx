"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Loader2, Save, ArrowLeft, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ImageUploadField } from "@/components/ui/image-upload-field"
import { useToast } from "@/components/ui/use-toast"

export interface UniversityFormValues {
  id?: string
  name: string
  chineseName: string
  country: string
  city: string
  province: string
  about: string
  logoUrl: string
  coverUrl: string
  website: string
  foundedYear: string
  ranking: string
  studentCount: string
  isFeatured: boolean
  isActive: boolean
}

export const EMPTY_UNIVERSITY: UniversityFormValues = {
  name: "", chineseName: "", country: "China", city: "", province: "", about: "",
  logoUrl: "", coverUrl: "", website: "", foundedYear: "", ranking: "",
  studentCount: "", isFeatured: false, isActive: true,
}

const inputStyle = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.12)",
  color: "white",
} as const

function Field({
  label, hint, children, required,
}: { label: string; hint?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-white/80">
        {label}
        {required && <span style={{ color: "#C8102E" }}> *</span>}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block text-[11.5px]" style={{ color: "rgba(255,255,255,0.35)" }}>
          {hint}
        </span>
      )}
    </label>
  )
}

export function UniversityForm({
  initial,
  programCount = 0,
}: {
  initial: UniversityFormValues
  programCount?: number
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [v, setV] = useState<UniversityFormValues>(initial)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const isEdit = Boolean(initial.id)
  const set = <K extends keyof UniversityFormValues>(k: K, val: UniversityFormValues[K]) =>
    setV((prev) => ({ ...prev, [k]: val }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!v.name.trim() || !v.city.trim()) {
      toast({ title: "Name and city are required", variant: "destructive" })
      return
    }
    setSaving(true)
    try {
      const res = await fetch(
        isEdit ? `/api/admin/universities/${initial.id}` : "/api/admin/universities",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(v),
        }
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast({
          title: data.error ?? "Could not save the university",
          variant: "destructive",
        })
        return
      }
      toast({ title: isEdit ? "University updated" : `${v.name} added` })
      router.push("/admin/universities")
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!initial.id) return
    const warning =
      programCount > 0
        ? `${v.name} has ${programCount} programme(s) attached. It will be hidden from the public site rather than deleted. Continue?`
        : `Delete ${v.name}? This cannot be undone.`
    if (!window.confirm(warning)) return

    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/universities/${initial.id}`, { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast({ title: data.error ?? "Could not delete", variant: "destructive" })
        return
      }
      toast({ title: data.hidden ? "University hidden" : "University deleted", description: data.message })
      router.push("/admin/universities")
      router.refresh()
    } finally {
      setDeleting(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      {/* Identity */}
      <section className="ea-card space-y-4 p-5">
        <h2 className="text-[15px] font-bold text-white">School details</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="University name" required hint="Exactly as it should appear publicly">
            <input
              value={v.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Hangzhou Normal University"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
              required
            />
          </Field>

          <Field label="Local-language name" hint="Optional — shown under the English name">
            <input
              value={v.chineseName}
              onChange={(e) => set("chineseName", e.target.value)}
              placeholder="杭州师范大学"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
            />
          </Field>

          <Field label="Country" required>
            <input
              list="university-countries"
              value={v.country}
              onChange={(e) => set("country", e.target.value)}
              placeholder="China"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
              required
            />
            <datalist id="university-countries">
              <option value="China" />
              <option value="Malaysia" />
            </datalist>
          </Field>

          <Field label="City" required>
            <input
              value={v.city}
              onChange={(e) => set("city", e.target.value)}
              placeholder="Hangzhou"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
              required
            />
          </Field>

          <Field label="Province / state" hint="Optional">
            <input
              value={v.province}
              onChange={(e) => set("province", e.target.value)}
              placeholder="Zhejiang"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
            />
          </Field>
        </div>

        <Field label="About this university" hint="Leave a blank line between paragraphs">
          <textarea
            value={v.about}
            onChange={(e) => set("about", e.target.value)}
            rows={6}
            placeholder="What the school is known for, its campus, its international student community…"
            className="w-full resize-y rounded-lg px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-white/25"
            style={inputStyle}
          />
        </Field>

        <Field label="Official website" hint="Optional">
          <input
            type="url"
            value={v.website}
            onChange={(e) => set("website", e.target.value)}
            placeholder="https://www.example.edu.cn"
            className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
            style={inputStyle}
          />
        </Field>
      </section>

      {/* Images */}
      <section className="ea-card space-y-4 p-5">
        <h2 className="text-[15px] font-bold text-white">Photos</h2>
        <p className="-mt-2 text-[12.5px]" style={{ color: "rgba(255,255,255,0.4)" }}>
          The cover photo runs across the top of the school page. The logo sits over it.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <ImageUploadField
            value={v.coverUrl}
            onChange={(url) => set("coverUrl", url)}
            label="Cover photo (campus)"
          />
          <ImageUploadField
            value={v.logoUrl}
            onChange={(url) => set("logoUrl", url)}
            label="Logo / crest"
          />
        </div>
      </section>

      {/* Numbers */}
      <section className="ea-card space-y-4 p-5">
        <h2 className="text-[15px] font-bold text-white">Facts shown on the page</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="National ranking" hint="Lower is better. Leave blank to hide.">
            <input
              type="number"
              min={1}
              value={v.ranking}
              onChange={(e) => set("ranking", e.target.value)}
              placeholder="42"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
            />
          </Field>
          <Field label="Founded" hint="Year">
            <input
              type="number"
              min={800}
              max={new Date().getFullYear()}
              value={v.foundedYear}
              onChange={(e) => set("foundedYear", e.target.value)}
              placeholder="1908"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
            />
          </Field>
          <Field label="Students" hint="Total enrolled">
            <input
              type="number"
              min={0}
              value={v.studentCount}
              onChange={(e) => set("studentCount", e.target.value)}
              placeholder="32000"
              className="w-full rounded-lg px-3 py-2.5 text-sm outline-none focus:border-white/25"
              style={inputStyle}
            />
          </Field>
        </div>
      </section>

      {/* Visibility */}
      <section className="ea-card space-y-3 p-5">
        <h2 className="text-[15px] font-bold text-white">Visibility</h2>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={v.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
          />
          <span>
            <span className="block text-[13.5px] font-semibold text-white/85">Show on the public site</span>
            <span className="block text-[12px]" style={{ color: "rgba(255,255,255,0.4)" }}>
              Turn off to hide the school and its page without deleting anything.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={v.isFeatured}
            onChange={(e) => set("isFeatured", e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#D4AF37]"
          />
          <span>
            <span className="block text-[13.5px] font-semibold text-white/85">Feature this university</span>
            <span className="block text-[12px]" style={{ color: "rgba(255,255,255,0.4)" }}>
              Featured schools appear first and show on the home page.
            </span>
          </span>
        </label>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={saving}
          className="gap-2 font-semibold"
          style={{ background: "#D4AF37", color: "#05091a" }}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isEdit ? "Save changes" : "Add university"}
        </Button>

        <Button type="button" variant="ghost" asChild className="gap-2 text-white/60 hover:text-white">
          <Link href="/admin/universities">
            <ArrowLeft className="h-4 w-4" />
            Cancel
          </Link>
        </Button>

        {isEdit && (
          <Button
            type="button"
            variant="ghost"
            onClick={remove}
            disabled={deleting}
            className="ml-auto gap-2 text-red-400 hover:bg-red-500/10 hover:text-red-300"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {programCount > 0 ? "Hide school" : "Delete"}
          </Button>
        )}
      </div>
    </form>
  )
}
