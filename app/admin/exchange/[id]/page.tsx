import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDate } from "@/lib/utils"
import { DIRECTIONS, METHODS, PURPOSES, money, type Direction, type Method, type Purpose } from "@/lib/exchange"
import { ExchangeRequestActions } from "@/components/admin/exchange-request-actions"

export const dynamic = "force-dynamic"

const Line = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 border-b py-2.5 last:border-0">
    <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
    <dd className="min-w-0 break-words text-right text-sm font-medium">{children || "—"}</dd>
  </div>
)

/** One money exchange request, for the team: what the customer wants, where the money must arrive, and the step it is at. */
export default async function AdminExchangeRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session || !["ADMIN", "SUPER_ADMIN"].includes(session.user.role)) redirect("/dashboard")

  const { id } = await params
  const r = await db.exchangeRequest.findUnique({ where: { id } })
  if (!r) notFound()

  const d = DIRECTIONS[r.direction as Direction]
  const method = r.payoutMethod ? METHODS[r.payoutMethod as Method] : null

  return (
    <div className="space-y-6">
      <Link href="/admin/exchange" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All requests</Link>
      <PageHeader title={`${money(r.amount, r.currency)}${r.convertedAmount && d ? ` → ${money(r.convertedAmount, d.get)}` : ""}`} description={`${r.fullName} · ${formatDate(r.createdAt)}`} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle className="text-base">The request</CardTitle><StatusBadge status={r.status} /></CardHeader>
          <CardContent>
            <dl>
              <Line label="Service">{d ? `${d.label} (${d.short})` : r.direction}</Line>
              <Line label="Customer pays">{money(r.amount, r.currency)}</Line>
              <Line label="To be received">{r.convertedAmount && d ? money(r.convertedAmount, d.get) : null}</Line>
              <Line label="Rate on the day">{r.rateUsed ? (r.direction === "TZS_TO_RMB" ? `1 RMB = ${money(1 / r.rateUsed, "TZS")}` : `1 RMB = ${money(r.rateUsed, "TZS")}`) : null}</Line>
              <Line label="Money is for">{r.purpose ? PURPOSES[r.purpose as Purpose] : null}</Line>
              {r.purpose === "SUPPLIER" && <Line label="Supplier">{r.supplierName}</Line>}
              <Line label="Customer's note">{r.notes}</Line>
              {r.completedAt && <Line label="Done on">{formatDate(r.completedAt)}</Line>}
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Where the money goes</CardTitle></CardHeader>
            <CardContent>
              <dl>
                <Line label="Receive by">{method?.label}</Line>
                <Line label="Name on the account">{r.payoutName}</Line>
                <Line label={method?.account ?? "Account"}>{r.payoutAccount}</Line>
                {(method?.bank || r.payoutBank) && <Line label={method?.bank ?? "Bank"}>{r.payoutBank}</Line>}
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Customer</CardTitle></CardHeader>
            <CardContent>
              <dl>
                <Line label="Name">{r.fullName}</Line>
                <Line label="Phone"><a href={`tel:${r.phone}`} className="underline-offset-2 hover:underline">{r.phone}</a></Line>
                <Line label="Email">{r.email}</Line>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Process</CardTitle></CardHeader>
        <CardContent><ExchangeRequestActions id={r.id} status={r.status} adminNotes={r.adminNotes ?? ""} /></CardContent>
      </Card>
    </div>
  )
}
