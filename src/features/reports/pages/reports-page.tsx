import {
  exportSalesWorkbook,
  reportDateMatches,
} from "@/features/reports/services/sales-excel-export.service";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { useMemo, useState } from "react";
import { Download, Boxes, ArrowDownUp, ShoppingCart, ReceiptText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { SectionNav } from "@/components/ui/section-nav";
import { MultiSelectFilter } from "@/components/ui/multi-select-filter";
import { Select } from "@/components/ui/select";
import { inventoryService } from "@/features/inventory/services/inventory.service";
import { purchaseService } from "@/features/purchases/services/purchase.service";
import { saleService } from "@/features/sales/services/sale.service";
import { salePaymentMethodLabel, saleStatusLabel } from "@/features/sales/utils/sale-labels";
import { calculateSaleItemProfit } from "@/features/sales/utils/sale-profit";
import { movementLabel } from "@/features/inventory/utils/movement-labels";
import { excelExportService } from "@/lib/excel-export.service";
import { inventoryReportExportService } from "@/features/reports/services/inventory-report-export.service";
import { useToast } from "@/components/ui/toast";

type ReportType = "stock" | "movements" | "purchases" | "sales";

const cards = [
  { id: "stock", label: "Stock actual", icon: Boxes },
  { id: "movements", label: "Movimientos de inventario", icon: ArrowDownUp },
  { id: "purchases", label: "Compras", icon: ShoppingCart },
  { id: "sales", label: "Ventas", icon: ReceiptText },
] as const;

const money = (amount: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(amount);

export const ReportsPage = () => {
  const toast = useToast();
  const { user } = useAuth();
  const [type, setType] = useState<ReportType>("stock");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("ALL");
  const [selectedSellers, setSelectedSellers] = useState<string[]>([]);
  const stocksQuery = useQuery({
    queryKey: ["reports", "stocks"],
    queryFn: inventoryService.getStocks,
    staleTime: 60_000,
  });
  const movementsQuery = useQuery({
    queryKey: ["reports", "movements"],
    queryFn: inventoryService.getMovements,
    staleTime: 60_000,
  });
  const purchasesQuery = useQuery({
    queryKey: ["reports", "purchases"],
    queryFn: purchaseService.getPurchases,
    staleTime: 60_000,
  });
  const salesQuery = useQuery({
    queryKey: ["reports", "sales", user?.companyId, user?.id],
    enabled: Boolean(user),
    queryFn: saleService.getSales,
    staleTime: 30_000,
  });
  const term = search.toLowerCase();
  const sellers = useMemo(
    () =>
      [...new Set((salesQuery.data ?? []).map((sale) => sale.createdBy).filter(Boolean))].sort(),
    [salesQuery.data],
  );
  const stocks = useMemo(
    () =>
      (stocksQuery.data ?? []).filter(
        (row) =>
          `${row.sku} ${row.productName} ${row.warehouseName}`.toLowerCase().includes(term) &&
          (status === "ALL" ||
            (status === "LOW" && row.quantity <= row.minimum) ||
            (status === "AVAILABLE" && row.quantity > row.minimum)),
      ),
    [stocksQuery.data, term, status],
  );
  const movements = useMemo(
    () =>
      (movementsQuery.data ?? []).filter(
        (row) =>
          `${row.sku} ${row.productName} ${row.warehouseName} ${row.type}`
            .toLowerCase()
            .includes(term) && reportDateMatches(row.createdAt, from, to),
      ),
    [movementsQuery.data, term, from, to],
  );
  const purchases = useMemo(
    () =>
      (purchasesQuery.data ?? []).filter(
        (row) =>
          `${row.number} ${row.supplierName}`.toLowerCase().includes(term) &&
          (status === "ALL" || row.status === status) &&
          reportDateMatches(row.purchasedAt ?? row.createdAt, from, to),
      ),
    [purchasesQuery.data, term, status, from, to],
  );
  const sales = useMemo(
    () =>
      (salesQuery.data ?? []).filter(
        (row) =>
          `${row.number} ${row.customerName} ${row.createdBy}`.toLowerCase().includes(term) &&
          (status === "ALL" || row.status === status) &&
          (!selectedSellers.length || selectedSellers.includes(row.createdBy)) &&
          reportDateMatches(row.createdAt, from, to),
      ),
    [salesQuery.data, term, status, selectedSellers, from, to],
  );
  const card = cards.find((item) => item.id === type)!;
  const currentQuery = {
    stock: stocksQuery,
    movements: movementsQuery,
    purchases: purchasesQuery,
    sales: salesQuery,
  }[type];

  const exportCurrent = async () => {
    try {
      if (type === "stock") return await inventoryReportExportService.downloadWorkbook();
      if (type === "movements")
        return excelExportService.exportCsv(
          "reporte-movimientos",
          [
            { header: "Fecha", value: (row) => row.createdAt },
            { header: "Tipo", value: (row) => movementLabel(row.type) },
            { header: "SKU", value: (row) => row.sku },
            { header: "Producto", value: (row) => row.productName },
            { header: "Cantidad", value: (row) => row.quantity },
            { header: "Referencia", value: (row) => row.reference },
            { header: "Responsable", value: (row) => row.responsible || "Sistema Superior" },
          ],
          movements,
        );
      if (type === "purchases")
        return excelExportService.exportCsv(
          "reporte-compras",
          [
            { header: "N° compra", value: (row) => row.number },
            { header: "Proveedor", value: (row) => row.supplierName },
            { header: "Fecha", value: (row) => row.purchasedAt ?? row.createdAt },
            { header: "Estado", value: (row) => row.status },
            { header: "Total", value: (row) => row.total },
          ],
          purchases,
        );
      await exportSalesWorkbook(sales, from, to);
    } catch {
      toast.error("No se pudo generar el reporte. Inténtalo nuevamente.");
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-[var(--erp-page-gutter)]">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Reportes</h1>
        <p className="mt-1 text-sm text-muted">
          Consulta y exporta los resultados de la operación.
        </p>
      </header>
      <SectionNav
        label="Tipos de reporte"
        items={cards}
        active={type}
        onChange={(report) => {
          setType(report);
          setStatus("ALL");
          setSelectedSellers([]);
        }}
      />
      <Panel className="overflow-visible">
        <PanelHeader className="justify-between rounded-t-xl">
          <div>
            <h2 className="text-sm font-semibold">{card.label}</h2>
            {type === "stock" && (
              <p className="mt-1 text-xs text-muted">
                El archivo Excel incluye costos, IGV, márgenes y precios de venta.
              </p>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() => void exportCurrent()}
            className="h-9 gap-2 border-line text-primary"
            disabled={currentQuery.isPending || currentQuery.isError}
          >
            <Download className="size-4" aria-hidden="true" />
            {type === "stock" || type === "sales" ? "Exportar Excel" : "Exportar CSV"}
          </Button>
        </PanelHeader>
        <PanelHeader className="border-b-0">
          <div className="w-full sm:w-72">
            <SearchInput
              aria-label="Buscar en el reporte"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                type === "sales"
                  ? "Buscar venta, cliente o vendedor…"
                  : type === "purchases"
                    ? "Buscar proveedor o compra…"
                    : "Buscar producto o código…"
              }
            />
          </div>
          {type !== "stock" && (
            <DateRangeFilter
              value={{ from, to }}
              onChange={(range) => {
                setFrom(range.from);
                setTo(range.to);
              }}
            />
          )}
          {type !== "movements" && <ReportStatus type={type} value={status} onChange={setStatus} />}
          {type === "sales" && (
            <MultiSelectFilter
              compact
              items={sellers}
              selectedItems={selectedSellers}
              onChange={setSelectedSellers}
              label="Filtrar vendedores"
              emptyLabel="Todos los vendedores"
              searchPlaceholder="Buscar vendedor…"
              selectedLabel={(count) => `${count} vendedor${count === 1 ? "" : "es"}`}
            />
          )}
        </PanelHeader>
        {currentQuery.isError ? (
          <p role="alert" className="border-t border-line p-5 text-sm text-danger">
            No se pudo cargar el reporte.
          </p>
        ) : (
          <ReportTable
            type={type}
            stocks={stocks}
            movements={movements}
            purchases={purchases}
            sales={sales}
            loading={currentQuery.isPending}
          />
        )}
      </Panel>
    </div>
  );
};

const statusOptions = {
  stock: [
    ["AVAILABLE", "Stock disponible"],
    ["LOW", "Stock bajo"],
  ],
  purchases: [
    ["RECEIVED", "Recibida"],
    ["PAID", "Pagada"],
  ],
  sales: [
    ["PAID", "Pagada"],
    ["PENDING_PAYMENT", "Pendiente de pago"],
    ["CANCELLED", "Anulada"],
  ],
} as const;

const ReportStatus = ({
  type,
  value,
  onChange,
}: {
  type: keyof typeof statusOptions;
  value: string;
  onChange: (value: string) => void;
}) => (
  <Select
    aria-label={type === "stock" ? "Nivel de stock" : "Estado"}
    className="h-9 border-line bg-surface sm:w-48"
    value={value}
    onChange={(event) => onChange(event.target.value)}
  >
    <option value="ALL">{type === "stock" ? "Todo el stock" : "Todos los estados"}</option>
    {statusOptions[type].map(([id, label]) => (
      <option key={id} value={id}>
        {label}
      </option>
    ))}
  </Select>
);

const ReportTable = ({
  type,
  stocks,
  movements,
  purchases,
  sales,
  loading,
}: {
  type: ReportType;
  stocks: Awaited<ReturnType<typeof inventoryService.getStocks>>;
  movements: Awaited<ReturnType<typeof inventoryService.getMovements>>;
  purchases: Awaited<ReturnType<typeof purchaseService.getPurchases>>;
  sales: Awaited<ReturnType<typeof saleService.getSales>>;
  loading: boolean;
}) => {
  const emptyMessage = loading
    ? "Cargando reporte…"
    : "No hay registros para los filtros seleccionados.";
  if (type === "stock")
    return (
      <DataTable
        label="Stock actual"
        rows={stocks}
        rowKey={(row) => row.id}
        emptyMessage={emptyMessage}
        className="min-w-[650px]"
        columns={[
          {
            label: "Producto",
            render: (row) => (
              <>
                <span className="font-semibold">{row.productName}</span>
                <span className="ml-2 font-mono text-xs text-muted">{row.sku}</span>
              </>
            ),
          },
          { label: "Almacén", render: (row) => row.warehouseName },
          {
            label: "Stock",
            align: "right",
            className: "tabular-nums",
            render: (row) => row.quantity,
          },
          {
            label: "Mín.",
            align: "right",
            className: "tabular-nums",
            render: (row) => row.minimum,
          },
          { label: "UM", render: (row) => row.unit },
          {
            label: "Valorizado",
            align: "right",
            className: "tabular-nums",
            render: (row) => money(row.quantity * row.unitCost),
          },
        ]}
      />
    );
  if (type === "movements")
    return (
      <DataTable
        label="Movimientos de inventario"
        rows={movements}
        rowKey={(row) => row.id}
        emptyMessage={emptyMessage}
        className="min-w-[650px]"
        columns={[
          { label: "Fecha", render: (row) => new Date(row.createdAt).toLocaleString("es-PE") },
          { label: "Tipo", render: (row) => movementLabel(row.type) },
          { label: "Producto", render: (row) => row.productName },
          { label: "Almacén", render: (row) => row.warehouseName },
          {
            label: "Cantidad",
            align: "right",
            className: "tabular-nums",
            render: (row) => `${row.quantity} ${row.unit}`,
          },
          { label: "Referencia", render: (row) => row.reference },
          { label: "Responsable", render: (row) => row.responsible || "Sistema Superior" },
        ]}
      />
    );
  if (type === "purchases")
    return (
      <DataTable
        label="Compras"
        rows={purchases}
        rowKey={(row) => row.id}
        emptyMessage={emptyMessage}
        className="min-w-[650px]"
        columns={[
          { label: "N° compra", render: (row) => row.number },
          { label: "Proveedor", render: (row) => row.supplierName },
          {
            label: "Fecha",
            render: (row) => new Date(row.purchasedAt ?? row.createdAt).toLocaleDateString("es-PE"),
          },
          {
            label: "Ítems",
            align: "right",
            className: "tabular-nums",
            render: (row) => row.items.length,
          },
          {
            label: "Total",
            align: "right",
            className: "tabular-nums",
            render: (row) => money(row.total),
          },
          { label: "Estado", render: (row) => row.status },
        ]}
      />
    );
  return (
    <DataTable
      label="Ventas"
      rows={sales.flatMap((sale) => sale.items.map((item) => ({ sale, item })))}
      rowKey={(row) => `${row.sale.id}-${row.item.id}`}
      emptyMessage={emptyMessage}
      className="min-w-[850px]"
      columns={[
        { label: "N° venta", render: (row) => row.sale.number },
        {
          label: "Producto",
          render: (row) => (
            <>
              <span className="font-semibold">{row.item.productName}</span>
              <span className="ml-2 font-mono text-xs text-muted">{row.item.sku}</span>
            </>
          ),
        },
        {
          label: "Cantidad",
          align: "right",
          className: "tabular-nums",
          render: (row) => `${row.item.quantity} ${row.item.unit}`,
        },
        {
          label: "Costo unit.",
          align: "right",
          className: "tabular-nums",
          render: (row) => money(row.item.unitCost),
        },
        {
          label: "Precio venta",
          align: "right",
          className: "tabular-nums",
          render: (row) => money(row.item.unitPrice),
        },
        {
          label: "Rentabilidad",
          align: "right",
          className: "tabular-nums",
          render: (row) => money(calculateSaleItemProfit(row.item)),
        },
        { label: "Vendedor", render: (row) => row.sale.createdBy },
        { label: "Estado", render: (row) => saleStatusLabel(row.sale.status) },
      ]}
    />
  );
};
