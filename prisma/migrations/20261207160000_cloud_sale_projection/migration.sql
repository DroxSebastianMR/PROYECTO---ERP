CREATE TABLE "CloudSale" (
    "saleId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payloadHash" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    CONSTRAINT "CloudSale_pkey" PRIMARY KEY ("saleId")
);

CREATE UNIQUE INDEX "CloudSale_eventId_key" ON "CloudSale"("eventId");
CREATE INDEX "CloudSale_companyId_createdAt_idx" ON "CloudSale"("companyId", "createdAt");
CREATE INDEX "CloudSale_companyId_createdById_createdAt_idx" ON "CloudSale"("companyId", "createdById", "createdAt");
