CREATE TABLE IF NOT EXISTS "CloudUserReplica" (
  "userId" UUID PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "companyId" UUID NOT NULL REFERENCES "Company"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "CloudUserReplica_companyId_idx" ON "CloudUserReplica"("companyId");
