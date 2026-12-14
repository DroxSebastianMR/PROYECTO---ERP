import { TablePagination } from "@/components/ui/table-pagination";
import { TABLE_PAGE_SIZE } from "@/lib/table-pagination";
import { useUrlSection } from "@/app/router/hooks/use-url-section";
import {
  exportSalesWorkbook,
  reportDateMatches,
} from "@/features/reports/services/sales-excel-export.service";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { useState } from "react";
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
import {
  salePaymentMethodLabel,
  salePaymentMethodLabels,
  saleStatusLabel,
  saleStatusLabels,
} from "@/features/sales/utils/sale-labels";
import { calculateSaleItemProfit } from "@/features/sales/utils/sale-profit";
import { movementLabel } from "@/features/inventory/utils/movement-labels";
import { excelExportService } from "@/lib/excel-export.service";
import { inventoryReportExportService } from "@/features/reports/services/inventory-report-export.service";
import { useToast } from "@/components/ui/toast";

type FilterKey =
  | "warehouse"
  | "unit"
  | "movement"
  | "responsible"
  | "supplier"
  | "payment"
  | "customer"
  | "seller";
type FilterSelections = Partial<Record<FilterKey, string[]>>;
const choices = (values: (string | null | undefined)[]) =>
  [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
const emptySelections: FilterSelections = {};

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
  const [type, setType] = useUrlSection<ReportType>("stock", [
    "stock",
    "movements",
    "purchases",
    "sales",
  ]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("ALL");
  const [allSelections, setAllSelections] = useState<Partial<Record<ReportType, FilterSelections>>>(
    {},
  );
  const selections = allSelections[type] ?? emptySelections;
  const stocksQuery = useQuery({
    queryKey: ["reports", "stocks"],
    enabled: type === "stock" || type === "purchases" || type === "sales",
    queryFn: inventoryService.getStocks,
    staleTime: 60_000,
  });
  const movementsQuery = useQuery({
    queryKey: ["reports", "movements"],
    enabled: type === "movements",
    queryFn: inventoryService.getMovements,
    staleTime: 60_000,
  });
  const purchasesQuery = useQuery({
    queryKey: ["reports", "purchases"],
    enabled: type === "purchases",
    queryFn: purchaseService.getPurchases,
    staleTime: 60_000,
  });
  const salesQuery = useQuery({
    queryKey: ["reports", "sales", user?.companyId, user?.id],
    enabled: Boolean(user) && type === "sales",
    queryFn: saleService.getSales,
    staleTime: 30_000,
  });
  const term = search.trim().toLowerCase();
  const stockRows = stocksQuery.data ?? [];
  const movementRows = movementsQuery.data ?? [];
  const purchaseRows = purchasesQuery.data ?? [];
  const saleRows = salesQuery.data ?? [];
  const warehouseNames = new Map(
    stockRows.map(({ warehouseId, warehouseName }) => [warehouseId, warehouseName]),
  );
  const paymentLabel = (value: string) =>
    salePaymentMethodLabels[value as keyof typeof salePaymentMethodLabels] ?? value;
  const has = (key: FilterKey, ...values: (string | null | undefined)[]) =>
    !selections[key]?.length || values.some((value) => value && selections[key]?.includes(value));
  const stocks = stockRows.filter(
    (row) =>
      `${row.sku} ${row.productName} ${row.warehouseName}`.toLowerCase().includes(term) &&
      has("warehouse", row.warehouseName) &&
      has("unit", row.unit) &&
      (status === "ALL" ||
        (status === "LOW" && row.quantity > 0 && row.quantity <= row.minimum) ||
        (status === "AVAILABLE" && row.quantity > row.minimum) ||
        (status === "OUT" && row.quantity <= 0)),
  );
  const movements = movementRows.filter(
    (row) =>
      `${row.sku} ${row.productName} ${row.warehouseName} ${row.reference} ${movementLabel(row.type)}`
        .toLowerCase()
        .includes(term) &&
      has("warehouse", row.warehouseName) &&
      has("movement", row.type) &&
      has("responsible", row.responsible || "Sistema Superior") &&
      reportDateMatches(row.createdAt, from, to),
  );
  const purchases = purchaseRows.filter(
    (row) =>
      `${row.number} ${row.supplierName} ${row.supplierDocumentNumber ?? ""} ${row.items.map(({ sku, productName }) => sku + " " + productName).join(" ")}`
        .toLowerCase()
        .includes(term) &&
      (status === "ALL" || row.status === status) &&
      has("supplier", row.supplierName) &&
      has("warehouse", row.warehouseId) &&
      has("payment", row.paymentMethod) &&
      reportDateMatches(row.purchasedAt ?? row.createdAt, from, to),
  );
  const sales = saleRows.filter(
    (row) =>
      `${row.number} ${row.customerName} ${row.createdBy} ${row.items.map(({ sku, productName }) => sku + " " + productName).join(" ")}`
        .toLowerCase()
        .includes(term) &&
      (status === "ALL" || row.status === status) &&
      has("customer", row.customerName) &&
      has("seller", row.createdById ?? row.createdBy) &&
      has("warehouse", row.warehouseId) &&
      has(
        "payment",
        ...(row.payments.length ? row.payments.map(({ method }) => method) : [row.paymentMethod]),
      ) &&
      reportDateMatches(row.createdAt, from, to),
  );
  const sellers = new Map(saleRows.map((row) => [row.createdById ?? row.createdBy, row.createdBy]));
  const salesWarehouses = new Map(saleRows.map((row) => [row.warehouseId, row.warehouseName]));
  const filterOptions: Record<
    ReportType,
    { key: FilterKey; label: string; items: string[]; getLabel?: (value: string) => string }[]
  > = {
    stock: [
      {
        key: "warehouse",
        label: "Almacenes",
        items: choices(stockRows.map(({ warehouseName }) => warehouseName)),
      },
      { key: "unit", label: "Unidades", items: choices(stockRows.map(({ unit }) => unit)) },
    ],
    movements: [
      {
        key: "warehouse",
        label: "Almacenes",
        items: choices(movementRows.map(({ warehouseName }) => warehouseName)),
      },
      {
        key: "movement",
        label: "Tipos de movimiento",
        items: choices(movementRows.map(({ type }) => type)),
        getLabel: (value) => movementLabel(value as (typeof movementRows)[number]["type"]),
      },
      {
        key: "responsible",
        label: "Responsables",
        items: choices(movementRows.map(({ responsible }) => responsible || "Sistema Superior")),
      },
    ],
    purchases: [
      {
        key: "supplier",
        label: "Proveedores",
        items: choices(purchaseRows.map(({ supplierName }) => supplierName)),
      },
      {
        key: "warehouse",
        label: "Almacenes",
        items: choices(
          purchaseRows
            .map(({ warehouseId }) => warehouseId)
            .filter((id) => id && warehouseNames.has(id)),
        ),
        getLabel: (id) => warehouseNames.get(id) ?? id,
      },
      {
        key: "payment",
        label: "Métodos de pago",
        items: choices(purchaseRows.map(({ paymentMethod }) => paymentMethod)),
        getLabel: paymentLabel,
      },
    ],
    sales: [
      {
        key: "seller",
        label: "Vendedores",
        items: choices([...sellers.keys()]),
        getLabel: (id) => sellers.get(id) ?? id,
      },
      {
        key: "customer",
        label: "Clientes",
        items: choices(saleRows.map(({ customerName }) => customerName)),
      },
      {
        key: "warehouse",
        label: "Tiendas / almacenes",
        items: choices(saleRows.map(({ warehouseId }) => warehouseId)),
        getLabel: (id) => salesWarehouses.get(id) ?? warehouseNames.get(id) ?? id,
      },
      {
        key: "payment",
        label: "Métodos de pago",
        items: choices(
          saleRows.flatMap((row) =>
            row.payments.length ? row.payments.map(({ method }) => method) : [row.paymentMethod],
          ),
        ),
        getLabel: paymentLabel,
      },
    ],
  };
  const total = {
    stock: stocks.length,
    movements: movements.length,
    purchases: purchases.length,
    sales: sales.reduce((count, sale) => count + sale.items.length, 0),
  }[type];
  const pageCount = Math.max(1, Math.ceil(total / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const offset = (currentPage - 1) * TABLE_PAGE_SIZE;
  const card = cards.find((item) => item.id === type)!;
  const currentQuery = {
    stock: stocksQuery,
    movements: movementsQuery,
    purchases: purchasesQuery,
    sales: salesQuery,
  }[type];

  const exportCurrent = async () => {
    try {
      if (type === "stock")
        return await inventoryReportExportService.downloadWorkbook({
          search: term,
          level: status,
          warehouses: selections.warehouse ?? [],
          units: selections.unit ?? [],
        });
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
    <div className="space-y-4 p-4 sm:p-[var(--cloud-page-gutter)]">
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
          setPage(1);
          setStatus("ALL");
          setSearch("");
          setFrom("");
          setTo("");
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
            disabled={currentQuery.isPending || currentQuery.isLoadingError}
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
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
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
                setPage(1);
                setFrom(range.from);
                setTo(range.to);
              }}
            />
          )}
          {type !== "movements" && (
            <ReportStatus
              type={type}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
          )}
          {filterOptions[type]
            .filter(({ items }) => items.length > 0)
            .map(({ key, label, items, getLabel }) => (
              <MultiSelectFilter
                key={key}
                compact
                items={items}
                getItemLabel={getLabel}
                selectedItems={selections[key] ?? []}
                onChange={(next) => {
                  setPage(1);
                  setAllSelections((previous) => ({
                    ...previous,
                    [type]: { ...(previous[type] ?? {}), [key]: next },
                  }));
                }}
                label={label}
                emptyLabel={label}
                searchPlaceholder="Buscar opción…"
                selectedLabel={(count) => `${label} (${count})`}
              />
            ))}
          {(search ||
            from ||
            to ||
            status !== "ALL" ||
            Object.values(selections).some((values) => values?.length)) && (
            <Button
              variant="ghost"
              type="button"
              className="h-9 text-muted"
              onClick={() => {
                setPage(1);
                setSearch("");
                setFrom("");
                setTo("");
                setStatus("ALL");
                setAllSelections((previous) => ({ ...previous, [type]: {} }));
              }}
            >
              Limpiar filtros
            </Button>
          )}
        </PanelHeader>
        {currentQuery.isLoadingError ? (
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
            offset={offset}
          />
        )}
        {!currentQuery.isLoadingError && (
          <TablePagination page={currentPage} pageCount={pageCount} setPage={setPage} />
        )}
      </Panel>
    </div>
  );
};

const statusOptions = {
  stock: [
    ["AVAILABLE", "Stock disponible"],
    ["LOW", "Stock bajo"],
    ["OUT", "Sin stock"],
  ],
  purchases: [
    ["DRAFT", "Borrador"],
    ["ORDERED", "Comprada"],
    ["RECEIVED", "Recibida"],
    ["PARTIALLY_RECEIVED", "Recepción parcial"],
    ["PENDING_PAYMENT", "Pendiente de pago"],
    ["PAID", "Pagada"],
    ["CANCELLED", "Anulada"],
  ],
  sales: Object.entries(saleStatusLabels),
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
  offset,
}: {
  type: ReportType;
  stocks: Awaited<ReturnType<typeof inventoryService.getStocks>>;
  movements: Awaited<ReturnType<typeof inventoryService.getMovements>>;
  purchases: Awaited<ReturnType<typeof purchaseService.getPurchases>>;
  sales: Awaited<ReturnType<typeof saleService.getSales>>;
  loading: boolean;
  offset: number;
}) => {
  const emptyMessage = loading
    ? "Cargando reporte…"
    : "No hay registros para los filtros seleccionados.";
  if (type === "stock")
    return (
      <DataTable
        label="Stock actual"
        rows={stocks.slice(offset, offset + TABLE_PAGE_SIZE)}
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
        rows={movements.slice(offset, offset + TABLE_PAGE_SIZE)}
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
        rows={purchases.slice(offset, offset + TABLE_PAGE_SIZE)}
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
      rows={sales
        .flatMap((sale) => sale.items.map((item) => ({ sale, item })))
        .slice(offset, offset + TABLE_PAGE_SIZE)}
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
