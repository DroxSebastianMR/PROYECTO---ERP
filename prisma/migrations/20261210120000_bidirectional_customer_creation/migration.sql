CREATE TABLE IF NOT EXISTS "CustomerSyncChange" (
  "sequence" BIGSERIAL NOT NULL PRIMARY KEY,
  "companyId" UUID NOT NULL,
  "payload" JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS "CustomerSyncChange_companyId_sequence_idx" ON "CustomerSyncChange" ("companyId", "sequence");
