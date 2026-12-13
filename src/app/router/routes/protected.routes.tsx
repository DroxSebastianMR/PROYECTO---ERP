import { NewProductPage } from "@/features/products/pages/new-product-page";
import { NewCustomerPage } from "@/features/customers/pages/new-customer-page";
import type { RouteObject } from "react-router-dom";
import { Navigate, useLocation } from "react-router-dom";
import { ProtectedRoute } from "@/app/router/guards/protected-route";
import { PermissionRoute } from "@/app/router/guards/permission-route";
import { LEGACY_MODULE_PATHS, PATHS } from "@/app/router/constants/paths";
import { AppLayout } from "@/layouts/app/app-layout";
import { DashboardPage } from "@/features/dashboard/pages";
import { ProductsPage } from "@/features/products/pages";
import { InventoryPage } from "@/features/inventory/pages";
import { PurchasesPage } from "@/features/purchases/pages";
import { NewSalePage, SalesPage } from "@/features/sales/pages";
import { CustomersPage } from "@/features/customers/pages";
import { UsersPage } from "@/features/users/pages";
import { CashPage } from "@/features/cash/pages";
import { ProfilePage } from "@/features/profile/pages/profile-page";
import { ReportsPage } from "@/features/reports/pages/reports-page";

function LegacyModuleRedirect({ path }: { path: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: path, search, hash }} replace />;
}

function LegacyProductsRedirect() {
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const section = params.get("seccion");
  if (section && !params.has("section")) params.set("section", section);
  params.delete("seccion");
  return (
    <Navigate to={{ pathname: PATHS.APP.PRODUCTS, search: params.toString(), hash }} replace />
  );
}

export const protectedRoutes: RouteObject[] = [
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          ...Object.entries(LEGACY_MODULE_PATHS).map(([path, target]) => ({
            path,
            element: <LegacyModuleRedirect path={target} />,
          })),
          {
            element: <PermissionRoute />,
            children: [
              { path: PATHS.APP.DASHBOARD, element: <DashboardPage /> },
              { path: PATHS.APP.PRODUCTS, element: <ProductsPage /> },
              { path: PATHS.APP.NEW_PRODUCT, element: <NewProductPage /> },
              { path: PATHS.APP.EDIT_PRODUCT, element: <ProductsPage /> },
              { path: PATHS.APP.LEGACY_PRODUCTS, element: <LegacyProductsRedirect /> },
              // Compatibility for previously shared barcode-printing links.
              { path: PATHS.APP.BARCODES, element: <Navigate to={PATHS.APP.PRODUCTS} replace /> },
              { path: PATHS.APP.INVENTORY, element: <InventoryPage /> },
              { path: PATHS.APP.PURCHASES, element: <PurchasesPage /> },
              { path: PATHS.APP.SALES, element: <SalesPage /> },
              { path: PATHS.APP.NEW_SALE, element: <NewSalePage /> },
              { path: PATHS.APP.CUSTOMERS, element: <CustomersPage /> },
              { path: PATHS.APP.NEW_CUSTOMER, element: <NewCustomerPage /> },
              { path: PATHS.APP.USERS, element: <UsersPage /> },
              { path: PATHS.APP.CASH, element: <CashPage /> },
              { path: PATHS.APP.PROFILE, element: <ProfilePage /> },
              { path: PATHS.APP.REPORTS, element: <ReportsPage /> },
            ],
          },
        ],
      },
    ],
  },
];
