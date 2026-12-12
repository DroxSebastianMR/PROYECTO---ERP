CREATE TABLE "SyncOutboxEvent" (
  "id" UUID NOT NULL,
  "type" TEXT NOT NULL,
  "aggregateId" UUID NOT NULL,
  "payload" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deliveredAt" TIMESTAMP(3),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  CONSTRAINT "SyncOutboxEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SyncOutboxEvent_type_aggregateId_key"
  ON "SyncOutboxEvent"("type", "aggregateId");
CREATE INDEX "SyncOutboxEvent_deliveredAt_nextAttemptAt_createdAt_idx"
  ON "SyncOutboxEvent"("deliveredAt", "nextAttemptAt", "createdAt");
