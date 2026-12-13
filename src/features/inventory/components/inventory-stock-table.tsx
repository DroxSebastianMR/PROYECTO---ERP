import { DataTable } from "@/components/ui/data-table";
import { SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RowActionButton } from "@/components/ui/row-actions";
import type { WarehouseStockItem } from "@/features/inventory/types/inventory.types";

interface InventoryStockTableProps {
  stocks: WarehouseStockItem[];
  onAdjust: (item: WarehouseStockItem) => void;
  canAdjust?: boolean;
  showWarehouse?: boolean;
}

export const InventoryStockTable = ({
  stocks,
  onAdjust,
  canAdjust = true,
  showWarehouse = false,
}: InventoryStockTableProps) => {
  return (
    <DataTable
      label="Existencias"
      rows={stocks}
      rowKey={(item) => item.id}
      emptyMessage="No se encontraron existencias."
      className="min-w-[760px]"
      columns={[
        {
          label: "SKU",
          className: "whitespace-nowrap font-mono font-medium text-ink",
          render: (item) => (
            <span className="rounded border border-slate-200/60 bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
              {item.sku}
            </span>
          ),
        },
        {
          label: "Producto",
          className: "font-semibold text-ink",
          render: (item) => item.productName,
        },
        ...(showWarehouse
          ? [{ label: "Almacén", render: (item: WarehouseStockItem) => item.warehouseName }]
          : []),
        {
          label: "Existencia",
          align: "right",
          className: "whitespace-nowrap font-bold text-ink",
          render: (item) => (
            <>
              {item.quantity}{" "}
              <span className="text-xs font-normal text-slate-500">{item.unit}</span>
            </>
          ),
        },
        {
          label: "Mínimo",
          align: "right",
          className: "whitespace-nowrap text-muted",
          render: (item) => (
            <>
              {item.minimum} {item.unit}
            </>
          ),
        },
        {
          label: "Disponible",
          align: "right",
          className: "whitespace-nowrap font-semibold text-emerald-600",
          render: (item) => (
            <>
              {Math.max(0, item.quantity - (item.reserved ?? 0))} {item.unit}
            </>
          ),
        },
        {
          label: "Valor inventario",
          align: "right",
          className: "whitespace-nowrap font-semibold text-muted",
          render: (item) => <>S/ {(item.quantity * item.unitCost).toFixed(2)}</>,
        },
        {
          label: "Estado",
          className: "whitespace-nowrap text-center",
          render: (item) => (
            <Badge
              variant={
                item.quantity === 0
                  ? "destructive"
                  : item.quantity <= item.minimum
                    ? "warning"
                    : "success"
              }
            >
              {item.quantity === 0
                ? "Agotado"
                : item.quantity <= item.minimum
                  ? "Stock bajo"
                  : "Normal"}
            </Badge>
          ),
        },
        ...(canAdjust
          ? [
              {
                label: "Acciones",
                align: "right" as const,
                className: "whitespace-nowrap",
                render: (item: WarehouseStockItem) => (
                  <RowActionButton
                    primary
                    icon={SlidersHorizontal}
                    label={"Ajustar " + item.productName}
                    onSelect={() => onAdjust(item)}
                  />
                ),
              },
            ]
          : []),
      ]}
    />
  );
};
