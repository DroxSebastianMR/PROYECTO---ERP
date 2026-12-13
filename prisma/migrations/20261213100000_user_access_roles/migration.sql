CREATE TABLE "UserAccessRole" (
  "userId" UUID PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "accessRoleId" UUID NOT NULL REFERENCES "AccessRole"("id") ON DELETE RESTRICT
);
CREATE INDEX "UserAccessRole_accessRoleId_idx" ON "UserAccessRole" ("accessRoleId");
ALTER TABLE "CloudUserReplica" ADD COLUMN "permissionCodes" TEXT[];
