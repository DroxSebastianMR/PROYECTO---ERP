import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

export async function readAssignedRole(userId: string, db: Prisma.TransactionClient = prisma) {
  const [role] = await db.$queryRaw<
    { id: string; name: string; isActive: boolean; permissions: string[] }[]
  >`
    SELECT r."id", r."name", r."isActive",
      COALESCE(array_agg(p."code") FILTER (WHERE p."isActive"), ARRAY[]::text[]) AS permissions
    FROM "UserAccessRole" a
    JOIN "User" u ON u."id" = a."userId"
    JOIN "AccessRole" r ON r."id" = a."accessRoleId" AND r."companyId" = u."companyId"
    LEFT JOIN "AccessRolePermission" rp ON rp."accessRoleId" = r."id"
    LEFT JOIN "PermissionDefinition" p ON p."id" = rp."permissionId"
    WHERE a."userId" = ${userId}::uuid
    GROUP BY r."id"
  `;
  return role ?? null;
}
