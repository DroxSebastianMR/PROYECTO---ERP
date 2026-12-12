import { Users, UserCheck, UserX, TrendingUp } from "lucide-react";
import { MetricCard } from "@/components/ui/panel";
import type { CustomerMetrics } from "@/features/customers/types/customer.types";

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export const CustomerMetricsView = ({ metrics }: { metrics: CustomerMetrics }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <MetricCard
      title="Total de clientes"
      icon={<Users className="size-5" />}
      value={metrics.totalCustomers}
      detail={`${metrics.empresaCount} empresas · ${metrics.naturalCount} personas naturales`}
    />
    <MetricCard
      title="Clientes activos"
      icon={<UserCheck className="size-5" />}
      value={metrics.activeCustomers}
      detail="Disponibles para operaciones"
    />
    <MetricCard
      title="Inactivos o bloqueados"
      icon={<UserX className="size-5" />}
      value={metrics.inactiveCustomers + metrics.blockedCustomers}
      detail={`${metrics.inactiveCustomers} inactivos · ${metrics.blockedCustomers} bloqueados`}
    />
    <MetricCard
      title="Ingresos de clientes"
      icon={<TrendingUp className="size-5" />}
      value={currency.format(metrics.totalRevenue)}
      detail="Importe acumulado de ventas"
    />
  </div>
);
