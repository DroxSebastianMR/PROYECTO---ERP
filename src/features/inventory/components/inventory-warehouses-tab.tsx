import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { WarehouseRecord } from "@/features/inventory/types/inventory.types";

const labels = { MAIN: "Principal", STORE: "Tienda", DEPOT: "Depósito", TEMPORARY: "Temporal" };

export const InventoryWarehousesTab = ({
  warehouses,
  onCreate,
}: {
  warehouses: WarehouseRecord[];
  onCreate: () => void;
}) => (
  <Panel>
    <PanelHeader className="justify-between border-b-0">
      <h2 className="text-sm font-semibold">Almacenes</h2>
      <Button
        onClick={onCreate}
        className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
      >
        <Plus className="size-4" aria-hidden="true" />
        Nuevo almacén
      </Button>
    </PanelHeader>
    <DataTable
      label="Almacenes"
      rows={warehouses}
      rowKey={(warehouse) => warehouse.id}
      emptyMessage="No hay almacenes registrados."
      className="min-w-[600px]"
      columns={[
        {
          label: "Almacén",
          className: "font-semibold",
          render: (warehouse) => (
            <>
              {warehouse.name}
              {warehouse.isPrimary && (
                <Badge variant="outline" className="ml-2">
                  Principal
                </Badge>
              )}
            </>
          ),
        },
        { label: "Código", className: "font-mono", render: (warehouse) => warehouse.code || "—" },
        {
          label: "Ubicación",
          render: (warehouse) => warehouse.address || "Sin ubicación registrada",
        },
        { label: "Tipo", render: (warehouse) => labels[warehouse.type] },
        {
          label: "Estado",
          render: (warehouse) => (
            <Badge variant={warehouse.isActive ? "success" : "secondary"}>
              {warehouse.isActive ? "Activo" : "Inactivo"}
            </Badge>
          ),
        },
      ]}
    />
  </Panel>
);
