"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"

/** The team's controls on one money exchange request: move it to the next step and keep a note. */
export function ExchangeRequestActions({ id, status, adminNotes }: { id: string; status: string; adminNotes: string }) {
  const router = useRouter()
  const { toast } = useToast()
  const [notes, setNotes] = useState(adminNotes)
  const [busy, setBusy] = useState("")
  const closed = status === "COMPLETED" || status === "CANCELLED"

  const save = async (body: { status?: string; adminNotes?: string }, key: string) => {
    setBusy(key)
    try {
      const res = await fetch(`/api/admin/exchange/requests/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      if (!res.ok) return toast({ title: "Not saved", description: (await res.json().catch(() => null))?.error || "Please try again.", variant: "destructive" })
      toast({ title: "Saved" })
      router.refresh()
    } finally {
      setBusy("")
    }
  }
  const spin = (key: string) => busy === key && <Loader2 className="mr-2 h-4 w-4 animate-spin" />

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="ex-team-note">Team note (the customer does not see this)</Label>
        <Textarea id="ex-team-note" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Rate agreed, how the customer paid, reference numbers..." />
        <Button size="sm" variant="outline" disabled={!!busy || notes === adminNotes} onClick={() => save({ adminNotes: notes }, "note")}>{spin("note")}Save note</Button>
      </div>
      {closed ? (
        <p className="text-sm text-muted-foreground">This request is closed.</p>
      ) : (
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {status === "SUBMITTED" && <Button disabled={!!busy} onClick={() => save({ status: "CONFIRMED" }, "CONFIRMED")}>{spin("CONFIRMED")}Rate confirmed with customer</Button>}
          {status === "CONFIRMED" && <Button disabled={!!busy} onClick={() => window.confirm("Mark as done? Only do this after the money has been paid in and sent out.") && save({ status: "COMPLETED" }, "COMPLETED")}>{spin("COMPLETED")}Mark as done</Button>}
          <Button variant="outline" disabled={!!busy} onClick={() => window.confirm("Cancel this request?") && save({ status: "CANCELLED" }, "CANCELLED")}>{spin("CANCELLED")}Cancel request</Button>
        </div>
      )}
    </div>
  )
}
