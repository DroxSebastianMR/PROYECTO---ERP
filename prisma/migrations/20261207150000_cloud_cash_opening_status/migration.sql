ALTER TABLE "CloudCashOpening"
  ADD COLUMN "closedAt" TIMESTAMP(3),
  ADD COLUMN "closeEventId" UUID;

CREATE UNIQUE INDEX "CloudCashOpening_closeEventId_key" ON "CloudCashOpening"("closeEventId");
