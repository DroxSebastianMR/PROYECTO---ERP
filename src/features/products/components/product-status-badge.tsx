import { Badge } from "@/components/ui/badge";
import type { Product } from "@/features/products/types/product.types";

interface ProductStatusBadgeProps {
  product: Product;
}

export const ProductStatusBadge = ({ product }: ProductStatusBadgeProps) => (
  <Badge variant={product.isActive ? "success" : "secondary"} className="gap-1.5 whitespace-nowrap">
    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
    {product.isActive ? "Activo" : "Inactivo"}
  </Badge>
);
