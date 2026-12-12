import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import type { InventoryMovementRecord } from "@/features/inventory/types/inventory.types";
import { movementDirection, movementLabel } from "@/features/inventory/utils/movement-labels";

interface InventoryMovementsTableProps {
  movements: InventoryMovementRecord[];
}

export const InventoryMovementsTable = ({ movements }: InventoryMovementsTableProps) => {
  return (
    <DataTable
      label="Movimientos de inventario"
      rows={movements}
      rowKey={(mov) => mov.id}
      emptyMessage="Sin movimientos registrados."
      className="min-w-[760px]"
      columns={[
        {
          label: "Tipo",
          className: "whitespace-nowrap",
          render: (mov) => {
            const direction = movementDirection(mov.type);
            return (
              <Badge
                variant={
                  direction === "in" ? "success" : direction === "out" ? "destructive" : "secondary"
                }
              >
                {movementLabel(mov.type)}
              </Badge>
            );
          },
        },
        {
          label: "SKU / Producto",
          render: (mov) => (
            <>
              <span className="mr-2 font-mono text-xs font-semibold text-slate-500">{mov.sku}</span>
              <span className="font-semibold text-slate-900">{mov.productName}</span>
            </>
          ),
        },
        {
          label: "Almacén",
          className: "whitespace-nowrap font-medium text-muted",
          render: (mov) => mov.warehouseName,
        },
        {
          label: "Cantidad",
          align: "right",
          className: "whitespace-nowrap font-bold text-ink",
          render: (mov) => {
            const direction = movementDirection(mov.type);
            return (
              <span className="tabular-nums">
                {direction === "in" ? "+" : direction === "out" ? "-" : ""}
                {mov.quantity} {mov.unit}
              </span>
            );
          },
        },
        { label: "Referencia / Motivo", className: "text-muted", render: (mov) => mov.reference },
        {
          label: "Responsable",
          className: "whitespace-nowrap text-muted",
          render: (mov) => mov.responsible || "Sistema Superior",
        },
        {
          label: "Fecha y Hora",
          align: "right",
          className: "whitespace-nowrap text-xs text-muted",
          render: (mov) => new Date(mov.createdAt).toLocaleString("es-PE"),
        },
      ]}
    />
  );
};
