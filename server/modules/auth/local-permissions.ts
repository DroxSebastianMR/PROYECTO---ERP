import type { UserRole } from "@prisma/client";
import { PERMISSIONS, type Permission } from "./permissions.js";

const cashierPermissions = new Set<Permission>([
  "sales.access",
  "sales.new_sale.access",
  "sales.new_sale.create",
  "sales.history.access",
  "sales.history.view_own",
  "customers.access",
  "customers.manage",
  "cash.access",
  "cash.sessions.manage",
  "cash.movements.manage",
]);

const centralWrites = /^(products|inventory|purchases|users)\..*manage$/;

export function localPermissions(role: UserRole, permissions: readonly Permission[]) {
  if (role === "ADMIN") return [...PERMISSIONS];

  return permissions.filter((permission) =>
    role === "SALES_PURCHASING"
      ? cashierPermissions.has(permission)
      : permission !== "settings.access" && !centralWrites.test(permission),
  );
}
