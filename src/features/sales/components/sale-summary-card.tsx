import { Badge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { SaleReceipt } from "@/features/sales/types/sale.types";
import { salePaymentMethodLabel, saleStatusLabel } from "@/features/sales/utils/sale-labels";

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const dateTime = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Lima",
});

export const SaleSummaryCard = ({ sale }: { sale: SaleReceipt }) => {
  const paymentMethod =
    new Set(sale.payments.map(({ method }) => method)).size > 1
      ? "Combinado"
      : salePaymentMethodLabel(sale.paymentMethod);
  const details = [
    ["Cliente", sale.customerName],
    ["Vendedor responsable", sale.createdBy],
    ["Tienda / almacén", sale.warehouseName],
    ["Método de pago", paymentMethod],
    ["Fecha y hora", dateTime.format(new Date(sale.createdAt))],
  ] as const;
  const paid = sale.status === "PAID" || sale.status === "DISPATCHED";

  return (
    <div className="space-y-3">
      <Panel className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted">
              {sale.documentType === "INVOICE" ? "Factura" : "Ticket de venta"}
            </p>
            <h3 className="mt-1 font-heading text-lg font-semibold">{sale.number}</h3>
          </div>
          <Badge
            className="gap-1.5"
            variant={paid ? "success" : sale.status === "CANCELLED" ? "destructive" : "secondary"}
          >
            <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
            {saleStatusLabel(sale.status)}
          </Badge>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-line pt-3">
          <span className="text-sm text-muted">Total de venta</span>
          <strong className="text-2xl font-semibold tabular-nums text-primary">
            {currency.format(sale.total)}
          </strong>
        </div>
      </Panel>

      <Panel>
        <dl className="divide-y divide-line text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-3 px-4 py-3">
              <dt className="shrink-0 text-xs font-medium text-muted">{label}</dt>
              <dd className="min-w-0 break-words text-right">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel>
        <PanelHeader className="justify-between">
          <h3 className="text-sm font-semibold">Productos vendidos</h3>
          <Badge variant="outline" className="border-line bg-surface">
            {sale.items.length} {sale.items.length === 1 ? "ítem" : "ítems"}
          </Badge>
        </PanelHeader>
        {sale.items.length ? (
          <ul className="divide-y divide-line">
            {sale.items.map((item) => (
              <li
                key={item.id || item.productId}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="break-words font-medium">{item.productName}</p>
                  <p className="mt-0.5 break-words text-xs tabular-nums text-muted">
                    {item.sku} · {item.quantity} {item.unit} × {currency.format(item.unitPrice)}
                  </p>
                </div>
                <span className="shrink-0 font-medium tabular-nums">
                  {currency.format(item.subtotal)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-4 text-sm text-muted">Este comprobante no tiene productos registrados.</p>
        )}
      </Panel>
    </div>
  );
};
