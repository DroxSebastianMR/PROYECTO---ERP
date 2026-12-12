import { CheckCircle2, Receipt, Tag, TrendingUp } from "lucide-react";
import { MetricCard } from "@/components/ui/panel";
import type { SaleMetrics as SalesTotals } from "@/features/sales/types/sale.types";

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export const SaleMetrics = ({ metrics }: { metrics: SalesTotals }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <MetricCard title="Ventas totales" icon={<Tag className="size-5" />} value={<span className="font-numeric">{currency.format(metrics.todayTotalSales)}</span>} detail="Importe de comprobantes emitidos" />
    <MetricCard title="Comprobantes" icon={<Receipt className="size-5" />} value={metrics.vouchersIssuedCount} detail="Comprobantes del período filtrado" />
    <MetricCard title="Ticket promedio" icon={<TrendingUp className="size-5" />} value={<span className="font-numeric">{currency.format(metrics.averageTicket)}</span>} detail="Monto medio por comprobante" />
    <MetricCard title="Efectividad de cobro" icon={<CheckCircle2 className="size-5" />} value={`${metrics.paidPercentage}%`} detail="Proporción de comprobantes pagados o entregados" />
  </div>
);
