import { matchPath, Navigate, Outlet, useLocation } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { canAccessPath } from "@/lib/access-control";

export const PermissionRoute = () => {
  const { user } = useAuth();
  const location = useLocation();
  const path = matchPath(PATHS.APP.EDIT_PRODUCT, location.pathname)
    ? PATHS.APP.EDIT_PRODUCT
    : (location.pathname as (typeof PATHS.APP)[keyof typeof PATHS.APP]);
  if (!canAccessPath(user ?? undefined, path)) return <Navigate to={PATHS.APP.PROFILE} replace />;
  return <Outlet />;
};
