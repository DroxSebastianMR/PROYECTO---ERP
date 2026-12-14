import { PATHS } from "@/app/router/constants/paths";
import type { AuthenticatedUser } from "@/features/auth/types/auth.types";
import {
  hasAnyPermission,
  hasPermission,
  permissionsForPath,
  type Permission,
} from "@/lib/permissions";

type AppPath = (typeof PATHS.APP)[keyof typeof PATHS.APP];

export const can = (
  user: Pick<AuthenticatedUser, "permissions" | "role"> | undefined,
  permission: Permission,
) => user?.role === "ADMIN" || hasPermission(user?.permissions, permission);

export const canAccessPath = (
  user: Pick<AuthenticatedUser, "permissions" | "role"> | undefined,
  path: AppPath,
) => {
  if (path === PATHS.APP.PROFILE) return Boolean(user);
  const permissions = permissionsForPath(path);
  return (
    permissions.length > 0 &&
    (user?.role === "ADMIN" || hasAnyPermission(user?.permissions, permissions))
  );
};
