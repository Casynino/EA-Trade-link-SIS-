-- APPLIED to the live database on 2026-12-24. Adds a place to keep each school's video and photo album.
-- Additive only: three new columns on "universities", nothing existing changes.
-- Apply with:
--   npx prisma db execute --file scripts/sql/20261224_university_media.sql --schema prisma/schema.prisma
BEGIN;
ALTER TABLE "universities" ADD COLUMN IF NOT EXISTS "videoUrl" TEXT;
ALTER TABLE "universities" ADD COLUMN IF NOT EXISTS "videoPosterUrl" TEXT;
ALTER TABLE "universities" ADD COLUMN IF NOT EXISTS "gallery" TEXT NOT NULL DEFAULT '[]';
COMMIT;
