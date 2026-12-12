import { Boxes, WalletCards, ArrowUpDown, AlertTriangle } from "lucide-react";
import { MetricCard } from "@/components/ui/panel";
import type { InventoryMetrics as InventorySummary } from "@/features/inventory/types/inventory.types";

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export const InventoryMetrics = ({ metrics }: { metrics: InventorySummary }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <MetricCard
      title="Unidades en stock"
      icon={<Boxes className="size-5" />}
      value={metrics.totalUnits.toLocaleString("es-PE")}
      detail="Unidades físicas en almacén"
    />
    <MetricCard
      title="Valor del inventario"
      icon={<WalletCards className="size-5" />}
      value={currency.format(metrics.inventoryValue)}
      detail="Valorizado al costo referencial"
    />
    <MetricCard
      title="Movimientos de hoy"
      icon={<ArrowUpDown className="size-5" />}
      value={metrics.todayMovementsCount}
      detail="Entradas, salidas y ajustes"
    />
    <MetricCard
      title="Productos con stock bajo"
      icon={<AlertTriangle className="size-5" />}
      value={metrics.lowStockItemsCount}
      detail="Bajo el límite mínimo"
      alert={metrics.lowStockItemsCount > 0}
    />
  </div>
);
