import { AlertTriangle, Boxes, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "@/components/ui/panel";
import type { ProductMetrics } from "@/features/products/types/product.types";

export const ProductMetricsSummary = ({ metrics }: { metrics: ProductMetrics }) => (
  <div className="grid gap-4 md:grid-cols-3">
    <MetricCard
      title="Total de productos"
      value={metrics.totalProducts}
      icon={<Boxes className="size-5" />}
      badge={<Badge variant="secondary">Catálogo</Badge>}
      detail={`${metrics.totalCategories} categorías en el catálogo`}
    />
    <MetricCard
      title="Productos activos"
      value={metrics.activeProducts}
      icon={<CheckCircle2 className="size-5" />}
      badge={
        <Badge variant="success">
          {metrics.activeProducts} de {metrics.totalProducts}
        </Badge>
      }
      detail="Productos habilitados en el catálogo"
    />
    <MetricCard
      title="Stock bajo o inactivos"
      value={metrics.lowStockProducts + metrics.inactiveProducts}
      icon={<AlertTriangle className="size-5" />}
      badge={
        <Badge variant="secondary">
          {metrics.lowStockProducts + metrics.inactiveProducts > 0 ? "Atención" : "Al día"}
        </Badge>
      }
      detail={`${metrics.lowStockProducts} por reponer · ${metrics.inactiveProducts} inactivos`}
    />
  </div>
);
