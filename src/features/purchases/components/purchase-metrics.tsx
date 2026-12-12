import { ShoppingCart, Clock, CheckCircle2, Truck } from "lucide-react";
import { MetricCard } from "@/components/ui/panel";
import type { PurchaseMetrics as PurchaseSummary } from "@/features/purchases/types/purchase.types";

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export const PurchaseMetrics = ({ metrics }: { metrics: PurchaseSummary }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <MetricCard
      title="Compras del mes"
      icon={<ShoppingCart className="size-5" />}
      value={currency.format(metrics.totalMonthPurchases)}
      detail="Ingresadas a almacén"
    />
    <MetricCard
      title="Órdenes pendientes"
      icon={<Clock className="size-5" />}
      value={metrics.pendingOrdersCount}
      detail="Pendientes de recepción"
    />
    <MetricCard
      title="Órdenes recepcionadas"
      icon={<CheckCircle2 className="size-5" />}
      value={metrics.receivedOrdersCount}
      detail="Stock cargado a almacén"
    />
    <MetricCard
      title="Proveedores"
      icon={<Truck className="size-5" />}
      value={metrics.suppliersCount}
      detail="Empresas suministradoras"
    />
  </div>
);
