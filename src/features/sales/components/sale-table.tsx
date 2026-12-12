import { Eye, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import type { SaleReceipt, SaleStatus } from "@/features/sales/types/sale.types";
import { salePaymentMethodLabel, saleStatusLabel } from "@/features/sales/utils/sale-labels";

interface SaleTableProps {
  sales: SaleReceipt[];
  showAdminColumns: boolean;
  emptyMessage: string;
  onView: (sale: SaleReceipt) => void;
  onPrint: (sale: SaleReceipt) => void;
}

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const dateTime = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Lima",
});
const statusVariants = {
  PAID: "success",
  DISPATCHED: "success",
  PENDING_PAYMENT: "warning",
  PARTIALLY_PAID: "warning",
  DRAFT: "secondary",
  CONFIRMED: "warning",
  PREPARING: "warning",
  CANCELLED: "destructive",
} as const satisfies Record<SaleStatus, string>;

export const SaleTable = ({
  sales,
  showAdminColumns,
  emptyMessage,
  onView,
  onPrint,
}: SaleTableProps) => (
  <DataTable
    label="Listado de ventas"
    rows={sales}
    rowKey={(sale) => sale.id}
    className={showAdminColumns ? "min-w-[960px]" : "min-w-[760px]"}
    emptyMessage={emptyMessage}
    columns={[
      {
        label: "Comprobante",
        render: (sale) => (
          <span className="rounded-md border border-line bg-surface-muted px-2 py-1 font-numeric text-xs">
            {sale.number}
          </span>
        ),
      },
      {
        label: "Cliente",
        render: (sale) => (
          <>
            <p className="font-semibold">{sale.customerName}</p>
            {sale.customerDocument && <p className="text-xs text-muted">{sale.customerDocument}</p>}
          </>
        ),
      },
      ...(showAdminColumns
        ? [
            { label: "Vendedor", render: (sale: SaleReceipt) => sale.createdBy },
            { label: "Tienda / almacén", render: (sale: SaleReceipt) => sale.warehouseName ?? "—" },
          ]
        : []),
      {
        label: "Método de pago",
        render: (sale) =>
          new Set(sale.payments.map(({ method }) => method)).size > 1
            ? "Combinado"
            : salePaymentMethodLabel(sale.paymentMethod),
      },
      {
        label: "Monto total",
        align: "right",
        className: "whitespace-nowrap font-numeric font-medium",
        render: (sale) => currency.format(sale.total),
      },
      {
        label: "Estado",
        render: (sale) => (
          <Badge variant={statusVariants[sale.status]} className="gap-1.5 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
            {saleStatusLabel(sale.status)}
          </Badge>
        ),
      },
      {
        label: "Fecha y hora",
        className: "whitespace-nowrap font-numeric text-xs",
        render: (sale) => dateTime.format(new Date(sale.createdAt)),
      },
      {
        label: "Acción",
        align: "right",
        className: "py-2",
        render: (sale) => (
          <div className="flex justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              className="size-8 p-0 text-muted hover:text-primary"
              title="Ver detalle"
              aria-label={`Ver detalle de ${sale.number}`}
              onClick={() => onView(sale)}
            >
              <Eye className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="size-8 p-0 text-muted hover:text-primary"
              title="Imprimir"
              aria-label={`Imprimir ${sale.number}`}
              onClick={() => onPrint(sale)}
            >
              <Printer className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ]}
  />
);
