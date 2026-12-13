import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { movementLabel } from "@/features/inventory/utils/movement-labels";
import { useEffect } from "react";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { TablePagination } from "@/components/ui/table-pagination";
import { SectionNav } from "@/components/ui/section-nav";
import { RefreshCw, RotateCcw, ArrowLeftRight, Boxes, Building2 } from "lucide-react";
import { useInventory } from "@/features/inventory/hooks/use-inventory";
import { InventoryMetrics } from "@/features/inventory/components/inventory-metrics";
import { InventoryStockTable } from "@/features/inventory/components/inventory-stock-table";
import { InventoryMovementsTable } from "@/features/inventory/components/inventory-movements-table";
import { InventoryWarehousesTab } from "@/features/inventory/components/inventory-warehouses-tab";
import { WarehouseFormModal } from "@/features/inventory/components/warehouse-form-modal";
import { StockAdjustmentModal } from "@/features/inventory/components/stock-adjustment-modal";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { can } from "@/lib/access-control";

const tabs = [
  { id: "stocks", label: "Stock actual", icon: Boxes },
  { id: "movements", label: "Movimientos", icon: ArrowLeftRight },
  { id: "warehouses", label: "Almacenes", icon: Building2 },
] as const;

export const InventoryPage = () => {
  const { user } = useAuth();
  const inventory = useInventory();
  const {
    movementDates,
    setMovementDates,
    movementType,
    setMovementType,
    movementTypes,
    activeTab,
    setActiveTab,
    stocks,
    movements,
    warehouses,
    stockWarehouse,
    stockWarehouseName,
    setStockWarehouse,
    isLoading,
    searchQuery,
    setSearchQuery,
    warehouseFilter,
    setWarehouseFilter,
    stockLevelFilter,
    setStockLevelFilter,
    warehousesList,
    metrics,
    pagination,
    isAdjustmentOpen,
    setIsAdjustmentOpen,
    selectedStockItem,
    isWarehouseOpen,
    setIsWarehouseOpen,
    isSubmitting,
    isCreatingWarehouse,
    handleOpenAdjustment,
    handleSaveAdjustment,
    handleCreateWarehouse,
  } = inventory;
  const canManageInventory = can(user ?? undefined, "inventory.adjustments.manage");
  const tabPermissions = {
    stocks: "inventory.stock.access",
    movements: "inventory.movements.access",
    warehouses: "inventory.warehouses.access",
  } as const;
  const visibleTabs = tabs.filter(({ id }) => can(user ?? undefined, tabPermissions[id]));
  const currentTab = visibleTabs.find(({ id }) => id === activeTab)?.id;
  const fallbackTab = visibleTabs[0]?.id;
  useEffect(() => {
    if (!currentTab && fallbackTab) setActiveTab(fallbackTab);
  }, [currentTab, fallbackTab, setActiveTab]);

  const resetFilters = () => {
    setSearchQuery("");
    setWarehouseFilter("ALL");
    setStockLevelFilter("ALL");
    setStockWarehouse("PRIMARY");
    setMovementDates({ from: "", to: "" });
    setMovementType("ALL");
  };

  return (
    <div className="space-y-4 p-4 sm:p-[var(--cloud-page-gutter)]">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Almacén e Inventario</h1>
        <p className="mt-1 text-sm text-muted">
          Existencias, movimientos y ubicaciones de la empresa.
        </p>
      </header>
      {visibleTabs.length > 0 && (
        <SectionNav
          label="Secciones de inventario"
          items={visibleTabs}
          active={activeTab}
          onChange={setActiveTab}
        />
      )}
      {isLoading ? (
        <p role="status" className="flex items-center gap-2 py-8 text-sm text-muted">
          <RefreshCw className="size-4 animate-spin text-primary" aria-hidden="true" />
          Cargando inventario…
        </p>
      ) : (
        currentTab && (
          <>
            <InventoryMetrics metrics={metrics} />
            {currentTab === "warehouses" ? (
              <InventoryWarehousesTab
                warehouses={warehouses}
                onCreate={() => setIsWarehouseOpen(true)}
              />
            ) : (
              <Panel>
                <PanelHeader className="border-b-0">
                  <div className="w-full sm:w-72">
                    <SearchInput
                      aria-label="Buscar existencias o movimientos"
                      placeholder="Buscar por código o producto…"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                    />
                  </div>
                  {currentTab === "movements" ? (
                    <Select
                      aria-label="Almacén"
                      className="h-9 border-line bg-surface sm:w-52"
                      value={warehouseFilter}
                      onChange={(event) => setWarehouseFilter(event.target.value)}
                    >
                      <option value="ALL">Todos los almacenes</option>
                      {warehousesList.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Select
                      aria-label="Nivel de stock"
                      className="h-9 border-line bg-surface sm:w-44"
                      value={stockLevelFilter}
                      onChange={(event) =>
                        setStockLevelFilter(event.target.value as typeof stockLevelFilter)
                      }
                    >
                      <option value="ALL">Todo el stock</option>
                      <option value="IN_STOCK">Con stock</option>
                      <option value="LOW_STOCK">Stock bajo</option>
                      <option value="OUT_OF_STOCK">Sin stock</option>
                    </Select>
                  )}
                  {currentTab === "stocks" && (
                    <Select
                      aria-label="Almacén de existencias"
                      className="h-9 border-line bg-surface sm:w-52"
                      value={stockWarehouse}
                      onChange={(event) => setStockWarehouse(event.target.value)}
                    >
                      <option value="PRIMARY">Almacén principal</option>
                      <option value="ALL">Todos los almacenes</option>
                      {warehouses
                        .filter(({ isPrimary }) => !isPrimary)
                        .map(({ id, name }) => (
                          <option key={id} value={id}>
                            {name}
                          </option>
                        ))}
                    </Select>
                  )}
                  {currentTab === "movements" && (
                    <>
                      <Select
                        aria-label="Tipo de movimiento"
                        className="h-9 border-line bg-surface sm:w-52"
                        value={movementType}
                        onChange={(event) => setMovementType(event.target.value)}
                      >
                        <option value="ALL">Todos los movimientos</option>
                        {movementTypes.map((type) => (
                          <option key={type} value={type}>
                            {movementLabel(type)}
                          </option>
                        ))}
                      </Select>
                      <DateRangeFilter value={movementDates} onChange={setMovementDates} />
                    </>
                  )}
                  {(movementDates.from ||
                    movementDates.to ||
                    movementType !== "ALL" ||
                    stockWarehouse !== "PRIMARY" ||
                    searchQuery ||
                    warehouseFilter !== "ALL" ||
                    stockLevelFilter !== "ALL") && (
                    <Button variant="ghost" onClick={resetFilters} className="h-9 gap-1 text-muted">
                      <RotateCcw className="size-4" aria-hidden="true" />
                      Limpiar
                    </Button>
                  )}
                  <span role="status" className="text-sm text-muted sm:ml-auto">
                    {currentTab === "stocks" && `${stockWarehouseName ?? "Todos los almacenes"} · `}
                    Mostrando {currentTab === "stocks" ? stocks.length : movements.length} de{" "}
                    {pagination.total}
                  </span>
                </PanelHeader>
                {currentTab === "stocks" ? (
                  <InventoryStockTable
                    stocks={stocks}
                    showWarehouse={!stockWarehouseName}
                    onAdjust={handleOpenAdjustment}
                    canAdjust={canManageInventory}
                  />
                ) : (
                  <InventoryMovementsTable movements={movements} />
                )}
                <TablePagination {...pagination} />
              </Panel>
            )}
          </>
        )
      )}
      <StockAdjustmentModal
        key={isAdjustmentOpen ? selectedStockItem?.productId : "closed"}
        isOpen={isAdjustmentOpen}
        onClose={() => setIsAdjustmentOpen(false)}
        stockItem={selectedStockItem}
        onSubmit={handleSaveAdjustment}
        isSubmitting={isSubmitting}
      />
      <WarehouseFormModal
        isOpen={isWarehouseOpen}
        onClose={() => setIsWarehouseOpen(false)}
        onSubmit={handleCreateWarehouse}
        isSubmitting={isCreatingWarehouse}
      />
    </div>
  );
};
