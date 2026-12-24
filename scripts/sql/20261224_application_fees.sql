-- Adds staged fees for study applications. Additive only: one new table,
-- one new column on payments, one new column on exchange_rates.
-- Apply with:
--   npx prisma db execute --file scripts/sql/20261224_application_fees.sql --schema prisma/schema.prisma
BEGIN;
-- AlterTable
ALTER TABLE "exchange_rates" ADD COLUMN     "usdToTzs" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "feeStage" TEXT;

-- CreateTable
CREATE TABLE "application_fees" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "applicationType" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DUE',
    "paidAt" TIMESTAMP(3),
    "paidVia" TEXT,
    "paidTzs" DOUBLE PRECISION,
    "rateUsed" DOUBLE PRECISION,
    "paymentId" TEXT,
    "markedById" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "application_fees_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "application_fees_applicationId_applicationType_idx" ON "application_fees"("applicationId", "applicationType");

-- CreateIndex
CREATE INDEX "application_fees_paymentId_idx" ON "application_fees"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "application_fees_applicationId_applicationType_code_key" ON "application_fees"("applicationId", "applicationType", "code");

COMMIT;
