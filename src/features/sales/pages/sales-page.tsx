import { TablePagination } from "@/components/ui/table-pagination";
import { useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown, RefreshCw, RotateCcw } from "lucide-react";

import { useSales } from "@/features/sales/hooks/use-sales";
import { SaleMetrics } from "@/features/sales/components/sale-metrics";
import { SaleTable } from "@/features/sales/components/sale-table";
import { SaleDetailSheet } from "@/features/sales/components/sale-detail-sheet";
import { SalePrintSummary } from "@/features/sales/components/sale-print-summary";
import { printSaleSummary } from "@/features/sales/services/sale-summary-print.service";
import { useToast } from "@/components/ui/toast";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { MultiSelectFilter } from "@/components/ui/multi-select-filter";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { salePaymentMethodLabels, saleStatusLabels } from "@/features/sales/utils/sale-labels";
import type { SalePaymentMethod, SaleReceipt, SaleStatus } from "@/features/sales/types/sale.types";

const optionLabel = (options: ReadonlyMap<string, string>, id: string) => {
  const name = options.get(id) ?? id;
  return [...options].some(([otherId, otherName]) => otherId !== id && otherName === name)
    ? `${name} · ${id.slice(0, 8)}`
    : name;
};

export const SalesPage = () => {
  const toast = useToast();
  const [printableSale, setPrintableSale] = useState<SaleReceipt | null>(null);
  const printId = "sales-history-printable";

  const handlePrint = (sale: SaleReceipt) => {
    flushSync(() => setPrintableSale(sale));
    if (!printSaleSummary(printId)) toast.error("No se pudo imprimir el comprobante.");
  };
  const {
    sales,
    isLoading,
    error,
    refresh,
    metrics,
    pagination,
    canViewAll,
    showAdminFilters,
    sellers,
    filterWarehouses,
    dimensions,
    updateDimensions,
    clearFilters,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    paymentFilter,
    setPaymentFilter,
    isDetailOpen,
    setIsDetailOpen,
    selectedSale,
    handleOpenDetailModal,
  } = useSales();
  const { sellerIds, warehouseIds, from, to } = dimensions;
  const hasFilters =
    Boolean(searchQuery || from || to || sellerIds.length || warehouseIds.length) ||
    statusFilter !== "ALL" ||
    paymentFilter !== "ALL";

  return (
    <div className="space-y-4 p-4 sm:p-[var(--cloud-page-gutter)]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ventas</h1>
          <p className="mt-1 text-sm text-muted">
            {canViewAll
              ? "Ventas de toda la empresa disponibles en Cloud."
              : "Tus ventas disponibles en Cloud."}
          </p>
        </div>
      </header>
      {isLoading ? (
        <p role="status" className="flex items-center gap-2 py-8 text-sm text-muted">
          <RefreshCw className="size-4 animate-spin text-primary" aria-hidden="true" />
          Cargando ventas…
        </p>
      ) : (
        <>
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4 text-sm text-danger"
            >
              <span>No se pudieron actualizar las ventas.</span>
              <Button variant="outline" onClick={() => void refresh()} className="h-8 border-line">
                Reintentar
              </Button>
            </div>
          )}
          <SaleMetrics metrics={metrics} />
          <Panel className="overflow-visible">
            <PanelHeader className="items-end rounded-t-xl border-b-0">
              <div className="w-full sm:w-72">
                <SearchInput
                  aria-label="Buscar por comprobante, cliente, vendedor o producto"
                  placeholder="Buscar venta, cliente, vendedor o producto…"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>
              <div className="relative w-full sm:w-48">
                <Select
                  aria-label="Método de pago"
                  value={paymentFilter}
                  onChange={(event) =>
                    setPaymentFilter(event.target.value as "ALL" | SalePaymentMethod)
                  }
                  className="h-9 border-line pr-8"
                >
                  <option value="ALL">Todos los métodos</option>
                  {Object.entries(salePaymentMethodLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-2.5 size-4 text-muted"
                  aria-hidden="true"
                />
              </div>
              <div className="relative w-full sm:w-48">
                <Select
                  aria-label="Estado de venta"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as "ALL" | SaleStatus)}
                  className="h-9 border-line pr-8"
                >
                  <option value="ALL">Todos los estados</option>
                  {Object.entries(saleStatusLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-2.5 size-4 text-muted"
                  aria-hidden="true"
                />
              </div>
              {showAdminFilters && (
                <>
                  <MultiSelectFilter
                    items={[...sellers.keys()]}
                    getItemLabel={(id) => optionLabel(sellers, id)}
                    selectedItems={sellerIds}
                    onChange={(ids) => updateDimensions({ sellerIds: ids })}
                    label="Filtrar vendedores"
                    emptyLabel="Todos los vendedores"
                    searchPlaceholder="Buscar vendedor..."
                    selectedLabel={(count) => `${count} seleccionados`}
                  />
                  <MultiSelectFilter
                    items={[...filterWarehouses.keys()]}
                    getItemLabel={(id) => optionLabel(filterWarehouses, id)}
                    selectedItems={warehouseIds}
                    onChange={(ids) => updateDimensions({ warehouseIds: ids })}
                    label="Filtrar tiendas o almacenes"
                    emptyLabel="Todas las tiendas"
                    searchPlaceholder="Buscar tienda o almacén..."
                    selectedLabel={(count) => `${count} seleccionadas`}
                  />
                </>
              )}
              <DateRangeFilter value={dimensions} onChange={updateDimensions} />
              {hasFilters && (
                <Button
                  variant="ghost"
                  onClick={clearFilters}
                  className="h-9 gap-1.5 px-2 text-muted"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Limpiar
                </Button>
              )}
              <span role="status" className="text-sm text-muted lg:ml-auto">
                Mostrando {sales.length} de {pagination.total} comprobantes
              </span>
            </PanelHeader>
            <SaleTable
              sales={sales}
              showAdminColumns={showAdminFilters}
              onView={handleOpenDetailModal}
              onPrint={(sale) => void handlePrint(sale)}
              emptyMessage={
                hasFilters
                  ? "No se encontraron ventas con esos filtros."
                  : "Aún no hay ventas disponibles en Cloud."
              }
            />
            <TablePagination {...pagination} />
          </Panel>
        </>
      )}
      <SaleDetailSheet
        onPrint={(sale) => void handlePrint(sale)}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        sale={selectedSale}
      />
      {printableSale && (
        <div hidden>
          <SalePrintSummary sale={printableSale} id={printId} />
        </div>
      )}
    </div>
  );
};
