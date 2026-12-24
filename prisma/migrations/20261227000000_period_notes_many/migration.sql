-- Several comments per period: drop the one-per-period constraint
DROP INDEX "PeriodNote_userId_kind_periodStart_key";

-- The writer of each comment
ALTER TABLE "PeriodNote" RENAME COLUMN "updatedBy" TO "author";

-- CreateIndex
CREATE INDEX "PeriodNote_userId_periodStart_idx" ON "PeriodNote"("userId", "periodStart");
