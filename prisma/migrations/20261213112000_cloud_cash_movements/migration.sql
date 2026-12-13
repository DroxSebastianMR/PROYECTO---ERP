CREATE TABLE "CloudCashMovement" (
  "id" UUID PRIMARY KEY,
  "companyId" UUID NOT NULL REFERENCES "Company"("id") ON DELETE CASCADE,
  "cashSessionId" UUID NOT NULL REFERENCES "CloudCashOpening"("cashSessionId") ON DELETE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL,
  "snapshot" JSONB NOT NULL
);
CREATE INDEX "CloudCashMovement_companyId_createdAt_idx" ON "CloudCashMovement" ("companyId", "createdAt");
