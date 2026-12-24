-- Per-student document list set by the admin at the matching step. Additive only.
ALTER TABLE "applications" ADD COLUMN "requirementsJson" TEXT;
ALTER TABLE "study_applications" ADD COLUMN "requirementsJson" TEXT;
