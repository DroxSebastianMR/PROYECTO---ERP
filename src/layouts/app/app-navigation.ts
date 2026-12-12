import {
  BarChart3, CircleUserRound, CreditCard, LayoutDashboard, Package,
  ShoppingCart, Tag, Users, Warehouse,
} from "lucide-react";
import { PATHS } from "@/app/router/constants/paths";

export const appNavigation = [
  {
    label: "Operaciones",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: PATHS.APP.DASHBOARD },
      { label: "Ventas", icon: Tag, path: PATHS.APP.SALES },
      { label: "Caja", icon: CreditCard, path: PATHS.APP.CASH },
      { label: "Clientes", icon: Users, path: PATHS.APP.CUSTOMERS },
    ],
  },
  {
    label: "Catálogo y stock",
    items: [
      { label: "Productos", icon: Package, path: PATHS.APP.PRODUCTS },
      { label: "Inventario", icon: Warehouse, path: PATHS.APP.INVENTORY },
      { label: "Compras", icon: ShoppingCart, path: PATHS.APP.PURCHASES },
    ],
  },
  {
    label: "Administración",
    items: [
      { label: "Reportes", icon: BarChart3, path: PATHS.APP.REPORTS },
      { label: "Usuarios", icon: CircleUserRound, path: PATHS.APP.USERS },
    ],
  },
] as const;
