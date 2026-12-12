CREATE TABLE "CloudCashOpening" (
  "eventId" UUID NOT NULL,
  "cashSessionId" UUID NOT NULL,
  "companyId" UUID NOT NULL,
  "cashRegisterId" UUID NOT NULL,
  "cashRegisterName" TEXT NOT NULL,
  "openedById" UUID NOT NULL,
  "openedByName" TEXT NOT NULL,
  "openedAt" TIMESTAMP(3) NOT NULL,
  "openingAmount" DECIMAL(12,2) NOT NULL,
  "openingNotes" TEXT,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CloudCashOpening_pkey" PRIMARY KEY ("eventId")
);

CREATE UNIQUE INDEX "CloudCashOpening_cashSessionId_key" ON "CloudCashOpening"("cashSessionId");
CREATE INDEX "CloudCashOpening_companyId_openedAt_idx" ON "CloudCashOpening"("companyId", "openedAt");
