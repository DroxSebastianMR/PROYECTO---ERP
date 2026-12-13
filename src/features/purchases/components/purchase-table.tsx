import { DataTable } from "@/components/ui/data-table";
import { RowActions } from "@/components/ui/row-actions";
import { Eye, FilePenLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PurchaseOrder } from "@/features/purchases/types/purchase.types";

interface PurchaseTableProps {
  purchases: PurchaseOrder[];
  onView: (purchase: PurchaseOrder) => void;
  onEdit: (purchase: PurchaseOrder) => void;
}

export const PurchaseTable = ({ purchases, onView, onEdit }: PurchaseTableProps) => {
  const formatPrice = (val: number) =>
    new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(val);

  return (
    <DataTable
      label="Órdenes de compra"
      rows={purchases}
      rowKey={(purchase) => purchase.id}
      emptyMessage="No se encontraron compras."
      className="min-w-[760px]"
      columns={[
        {
          label: "N° Orden",
          className: "whitespace-nowrap font-mono font-medium text-ink",
          render: (purchase) => (
            <span className="rounded border border-blue-100 bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700">
              {purchase.number}
            </span>
          ),
        },
        {
          label: "Proveedor",
          className: "font-semibold text-ink",
          render: (purchase) => purchase.supplierName,
        },
        {
          label: "Ítems",
          className: "whitespace-nowrap text-center font-medium text-muted",
          render: (purchase) => <>{purchase.items?.length || 0} ítems</>,
        },
        {
          label: "Total (S/)",
          align: "right",
          className: "whitespace-nowrap font-bold text-ink",
          render: (purchase) => formatPrice(purchase.total),
        },
        {
          label: "Estado",
          className: "whitespace-nowrap text-center",
          render: (purchase) => {
            const isReceived = ["RECEIVED", "PENDING_PAYMENT", "PAID"].includes(purchase.status);
            const isOrdered = purchase.status === "ORDERED";
            return isReceived ? (
              <Badge variant="success">Comprada · Recepcionada</Badge>
            ) : isOrdered ? (
              <Badge variant="warning">Comprada</Badge>
            ) : purchase.status === "DRAFT" ? (
              <Badge variant="secondary">Pendiente</Badge>
            ) : purchase.status === "PARTIALLY_RECEIVED" ? (
              <Badge variant="warning">Recepción parcial</Badge>
            ) : (
              <Badge variant="destructive">Anulado</Badge>
            );
          },
        },
        {
          label: "Fecha Emisión",
          align: "right",
          className: "whitespace-nowrap text-xs text-muted",
          render: (purchase) => new Date(purchase.createdAt).toLocaleDateString("es-PE"),
        },
        {
          label: "Acciones",
          align: "right",
          className: "whitespace-nowrap",
          render: (purchase) => (
            <RowActions
              label={`Acciones de ${purchase.number}`}
              actions={[
                {
                  label: "Ver detalle",
                  inline: true,
                  primary: true,
                  icon: Eye,
                  onSelect: () => onView(purchase),
                },
                {
                  label: "Editar compra",
                  inline: true,
                  icon: FilePenLine,
                  onSelect: () => onEdit(purchase),
                },
              ]}
            />
          ),
        },
      ]}
    />
  );
};
