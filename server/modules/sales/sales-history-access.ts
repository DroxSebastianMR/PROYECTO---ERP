import type { UserRole } from "@prisma/client";

export const canSeeAllSales = (role: UserRole | undefined, permissions: readonly string[]) =>
  role !== "SALES_PURCHASING" && permissions.includes("sales.history.view_all");

export const canFilterSalesByTeam = (role: UserRole, permissions: readonly string[]) =>
  role === "ADMIN" && canSeeAllSales(role, permissions);
