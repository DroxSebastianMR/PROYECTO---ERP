import { Layers, Package, Ruler } from "lucide-react";
import type { AuthenticatedUser } from "@/features/auth/types/auth.types";
import { can } from "@/lib/access-control";

const sections = [
  {
    id: "products",
    label: "Productos",
    breadcrumb: "Listado general",
    icon: Package,
    permission: "products.catalog.access",
  },
  {
    id: "categories",
    label: "Categorías",
    breadcrumb: "Categorías",
    icon: Layers,
    permission: "products.categories.access",
  },
  {
    id: "units",
    label: "Unidad de medida",
    breadcrumb: "Unidad de medida",
    icon: Ruler,
    permission: "products.units.access",
  },
] as const;

export const getProductNavigation = (
  user: AuthenticatedUser | undefined,
  requested: string | null,
) => {
  const tabs = sections.filter(({ permission }) => can(user, permission));
  return { tabs, current: tabs.find(({ id }) => id === requested) ?? tabs[0] };
};
