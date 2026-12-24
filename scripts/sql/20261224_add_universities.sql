BEGIN;
-- AlterTable
ALTER TABLE "opportunities" ADD COLUMN     "universityId" TEXT;

-- CreateTable
CREATE TABLE "universities" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "chineseName" TEXT,
    "country" TEXT NOT NULL DEFAULT 'China',
    "city" TEXT NOT NULL,
    "province" TEXT,
    "about" TEXT,
    "logoUrl" TEXT,
    "coverUrl" TEXT,
    "website" TEXT,
    "foundedYear" INTEGER,
    "ranking" INTEGER,
    "studentCount" INTEGER,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "universities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "universities_slug_key" ON "universities"("slug");

-- CreateIndex
CREATE INDEX "universities_isActive_isFeatured_idx" ON "universities"("isActive", "isFeatured");

-- CreateIndex
CREATE INDEX "universities_country_idx" ON "universities"("country");

-- CreateIndex
CREATE INDEX "opportunities_universityId_idx" ON "opportunities"("universityId");

-- CreateIndex
CREATE INDEX "opportunities_type_isActive_idx" ON "opportunities"("type", "isActive");

-- CreateIndex
CREATE INDEX "opportunities_degreeLevel_idx" ON "opportunities"("degreeLevel");

-- AddForeignKey
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_universityId_fkey" FOREIGN KEY ("universityId") REFERENCES "universities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
