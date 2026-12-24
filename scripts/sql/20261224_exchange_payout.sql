-- Money exchange: what the money is for and where it must arrive. Additive only; old rows keep NULL.
ALTER TABLE "exchange_requests" ADD COLUMN "purpose" TEXT;
ALTER TABLE "exchange_requests" ADD COLUMN "supplierName" TEXT;
ALTER TABLE "exchange_requests" ADD COLUMN "payoutMethod" TEXT;
ALTER TABLE "exchange_requests" ADD COLUMN "payoutName" TEXT;
ALTER TABLE "exchange_requests" ADD COLUMN "payoutAccount" TEXT;
ALTER TABLE "exchange_requests" ADD COLUMN "payoutBank" TEXT;
