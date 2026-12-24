import type { Prisma } from "@prisma/client"
import { db } from "@/lib/db"

/** The shared client, or the client of a transaction the caller is already in. */
type Client = Prisma.TransactionClient | typeof db
import { STAGE_FEES, type FeeStage } from "@/lib/study-process"

export type FeeLine = Awaited<ReturnType<typeof getFees>>[number]

export async function getFees(applicationId: string, applicationType: string) {
  return db.applicationFee.findMany({
    where: { applicationId, applicationType },
    orderBy: [{ createdAt: "asc" }, { code: "asc" }],
  })
}

/**
 * Puts a stage's fee lines on an application. Safe to call again: a line that
 * already exists is left exactly as it is, paid or not.
 */
export async function ensureStageFees(
  applicationId: string,
  applicationType: "application" | "study",
  userId: string,
  stage: FeeStage,
  client: Client = db
) {
  // Reaching the admission stage means the pre-admission stage was passed too.
  const stages: FeeStage[] = stage === "ADMISSION" ? ["PRE_ADMISSION", "ADMISSION"] : [stage]
  await client.applicationFee.createMany({
    data: stages.flatMap((s) =>
      STAGE_FEES[s].map((f) => ({
        applicationId, applicationType, userId, stage: s,
        code: f.code, label: f.label, amount: f.amount, currency: f.currency,
      }))
    ),
    skipDuplicates: true,
  })
}

/** Latest rates an admin saved. USD may not be set yet. */
export async function currentRates(client: Client = db): Promise<{ RMB: number | null; USD: number | null }> {
  const rate = await client.exchangeRate.findFirst({ orderBy: { updatedAt: "desc" } })
  return {
    RMB: rate?.rmbToTzs && rate.rmbToTzs > 0 ? rate.rmbToTzs : null,
    USD: rate?.usdToTzs && rate.usdToTzs > 0 ? rate.usdToTzs : null,
  }
}

/**
 * What a student would pay, in TZS, to settle everything still due in one
 * stage. `ok: false` when there is nothing due or a rate is missing; the
 * student then pays outside the site and an admin records it.
 */
export async function quoteStage(applicationId: string, applicationType: string, stage: string, client: Client = db) {
  const [lines, rates] = await Promise.all([
    client.applicationFee.findMany({ where: { applicationId, applicationType, stage, status: "DUE" }, orderBy: { code: "asc" } }),
    currentRates(client),
  ])
  if (lines.length === 0) return { ok: false as const, reason: "Nothing is due for this stage." }
  const missing = Array.from(new Set(lines.filter((l) => !rates[l.currency as "RMB" | "USD"]).map((l) => l.currency)))
  if (missing.length > 0) {
    return { ok: false as const, reason: `The ${missing.join(" and ")} rate is not set yet. Please pay at our office and we will record it.` }
  }
  const priced = lines.map((l) => {
    const rate = rates[l.currency as "RMB" | "USD"] as number
    return { line: l, rate, tzs: Math.ceil(l.amount * rate) }
  })
  return { ok: true as const, lines: priced, totalTzs: priced.reduce((n, p) => n + p.tzs, 0) }
}

/**
 * A payment made inside the site has completed: mark the lines it was for as
 * paid. Lines already paid are not touched, so a repeated webhook is harmless.
 */
export async function settleStageFromPayment(
  payment: {
    id: string
    applicationId: string | null
    applicationType: string | null
    feeStage: string | null
    method: string | null
    amount: number
  },
  client?: Prisma.TransactionClient
) {
  if (!payment.applicationId || !payment.applicationType || !payment.feeStage) return
  const { applicationId, applicationType, feeStage } = payment

  const run = async (c: Prisma.TransactionClient) => {
    const quote = await quoteStage(applicationId, applicationType, feeStage, c)
    const now = new Date()
    const paidVia = payment.method ?? "mobile_money"
    if (quote.ok) {
      // The rate may have changed since the payment was started. What is
      // stored is what was really charged, shared out across the lines.
      const scale = quote.totalTzs > 0 ? payment.amount / quote.totalTzs : 1
      for (const p of quote.lines) {
        const paidTzs = Math.round(p.tzs * scale)
        await c.applicationFee.updateMany({
          where: { id: p.line.id, status: "DUE" },
          data: { status: "PAID", paidAt: now, paidVia, paidTzs, rateUsed: paidTzs / p.line.amount, paymentId: payment.id },
        })
      }
      return
    }
    // A rate was removed after the payment started. The money is in, so the
    // lines are still settled; only the per-line TZS split is left blank.
    await c.applicationFee.updateMany({
      where: { applicationId, applicationType, stage: feeStage, status: "DUE" },
      data: { status: "PAID", paidAt: now, paidVia, paymentId: payment.id },
    })
  }

  // All lines of the stage are settled together or not at all.
  return client ? run(client) : db.$transaction(run, { timeout: 20_000, maxWait: 10_000 })
}
