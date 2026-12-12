import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { RecentSale, SaleStatus } from "@/features/dashboard/types/dashboard.types";

const statusVariant = { Pagado: "success", Pendiente: "warning", Anulado: "destructive" } as const satisfies Record<SaleStatus, string>;
const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
type RecentSalesProps = { sales: RecentSale[]; showAll: boolean; onToggle: () => void };

export const RecentSales = ({ sales, showAll, onToggle }: RecentSalesProps) => (
  <Panel>
    <PanelHeader className="justify-between border-b-0">
      <h2 className="font-heading text-base font-semibold">Últimas ventas</h2>
      {sales.length > 3 && <Button variant="ghost" onClick={onToggle} className="h-8 px-2 text-primary">{showAll ? "Ver menos" : "Ver todas"}</Button>}
    </PanelHeader>
    <DataTable
      label="Últimas ventas"
      rows={showAll ? sales : sales.slice(0, 3)}
      rowKey={(sale) => sale.id}
      className="min-w-[620px]"
      emptyMessage="Aún no hay ventas registradas."
      columns={[
        { label: "ID Venta", render: (sale) => sale.id },
        { label: "Cliente", render: (sale) => sale.customer },
        { label: "Fecha", render: (sale) => sale.date },
        { label: "Monto", align: "right", className: "whitespace-nowrap font-numeric", render: (sale) => currency.format(sale.amount) },
        { label: "Estado", render: (sale) => <Badge variant={statusVariant[sale.status]}>{sale.status}</Badge> },
      ]}
    />
  </Panel>
);
