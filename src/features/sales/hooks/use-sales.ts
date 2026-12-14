import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { productService } from "@/features/products/services/product.service";
import { customerService } from "@/features/customers/services/customer.service";
import type { CreateCustomerInput } from "@/features/customers/types/customer.types";
import { saleService } from "@/features/sales/services/sale.service";
import type {
  CreateSaleInput,
  SalePaymentMethod,
  SaleReceipt,
  SaleStatus,
} from "@/features/sales/types/sale.types";
import { can } from "@/lib/access-control";
import { UserRole } from "@/features/auth/types/auth.types";
import { useAuth } from "@/features/auth/hooks/use-auth";

const EMPTY_SALES: SaleReceipt[] = [];
const emptyDimensions = {
  sellerIds: [] as string[],
  warehouseIds: [] as string[],
  from: "",
  to: "",
};
const limaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const sellerKey = (sale: SaleReceipt) => sale.createdById ?? sale.createdBy;
const warehouseKey = (sale: SaleReceipt) => sale.warehouseId ?? "unassigned";
export const useSales = ({ pos = false } = {}) => {
  const { user } = useAuth();
  const client = useQueryClient();
  // Never restore another user's sales from the persisted React Query cache.
  const canViewAll =
    user?.role !== UserRole.SALES_PURCHASING && can(user ?? undefined, "sales.history.view_all");
  const showAdminFilters = user?.role === UserRole.ADMIN && canViewAll;
  const salesKey = ["sales", user?.companyId, user?.id, canViewAll] as const;
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | SaleStatus>("ALL");
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | SalePaymentMethod>("ALL");
  const [dimensions, setDimensions] = useState(emptyDimensions);
  const [page, setPage] = useState(1);
  const [isPOSOpen, setIsPOSOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<SaleReceipt | null>(null);
  const salesQuery = useQuery({
    queryKey: salesKey,
    queryFn: saleService.getSales,
    enabled: !pos,
  });
  const productsQuery = useQuery({
    queryKey: ["products", "sales", user?.companyId, user?.id],
    queryFn: productService.getSaleProducts,
    enabled: pos && can(user ?? undefined, "sales.new_sale.create"),
  });
  const customersQuery = useQuery({
    queryKey: ["customers"],
    queryFn: customerService.getCustomers,
    enabled: pos && can(user ?? undefined, "customers.access"),
  });
  const warehousesQuery = useQuery({
    queryKey: ["sales", "warehouse", user?.companyId, user?.id],
    queryFn: saleService.getWarehouses,
    enabled: pos && can(user ?? undefined, "sales.new_sale.create"),
  });
  const invalidate = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: salesKey }),
      client.invalidateQueries({ queryKey: ["reports", "sales"] }),
      client.invalidateQueries({ queryKey: ["inventory", "stocks"] }),
      client.invalidateQueries({ queryKey: ["inventory", "movements"] }),
      client.invalidateQueries({ queryKey: ["products"] }),
      client.invalidateQueries({ queryKey: ["cash"] }),
    ]);
  };
  const create = useMutation({
    mutationFn: saleService.createSale,
    onSuccess: () => {
      // La venta ya fue confirmada por la API. La sincronización es secundaria y
      // nunca debe impedir mostrar el ticket o finalizar el flujo del POS.
      void invalidate().catch(() => {
        // React Query volverá a sincronizar en su siguiente ciclo.
      });
      setIsPOSOpen(false);
    },
  });
  const createCustomer = useMutation({
    mutationFn: customerService.createCustomer,
    onSuccess: () => client.invalidateQueries({ queryKey: ["customers"] }),
  });
  const confirm = useMutation({ mutationFn: saleService.confirmSale, onSuccess: invalidate });
  const dispatch = useMutation({ mutationFn: saleService.dispatchSale, onSuccess: invalidate });
  const optionsQuery = useQuery({
    queryKey: ["sales-filter-options", user?.companyId, user?.id, showAdminFilters],
    queryFn: saleService.getFilterOptions,
    enabled: !pos && showAdminFilters,
  });
  const sales = salesQuery.data ?? EMPTY_SALES;
  const { sellers, warehouses } = useMemo(() => {
    const sellers = new Map(optionsQuery.data?.sellers.map(({ id, name }) => [id, name]));
    const warehouses = new Map(optionsQuery.data?.warehouses.map(({ id, name }) => [id, name]));
    for (const sale of sales) {
      if (!sellers.has(sellerKey(sale))) sellers.set(sellerKey(sale), sale.createdBy);
      const warehouse = warehouseKey(sale);
      if (!warehouses.has(warehouse)) {
        warehouses.set(
          warehouse,
          sale.warehouseName ??
            (sale.warehouseId ? "Tienda sin nombre registrado" : "Sin tienda asignada"),
        );
      }
    }
    return { sellers, warehouses };
  }, [optionsQuery.data, sales]);
  const filtered = useMemo(
    () =>
      sales.filter((sale) => {
        const term = searchQuery.trim().toLowerCase();
        const timestamp = new Date(sale.createdAt);
        const day = dimensions.from || dimensions.to ? limaDate.format(timestamp) : "";
        return (
          (!term ||
            sale.number.toLowerCase().includes(term) ||
            sale.customerName.toLowerCase().includes(term)) &&
          (!showAdminFilters ||
            !dimensions.sellerIds.length ||
            dimensions.sellerIds.includes(sellerKey(sale))) &&
          (!showAdminFilters ||
            !dimensions.warehouseIds.length ||
            dimensions.warehouseIds.includes(warehouseKey(sale))) &&
          (!dimensions.from || day >= dimensions.from) &&
          (!dimensions.to || day <= dimensions.to) &&
          (statusFilter === "ALL" || sale.status === statusFilter) &&
          (paymentFilter === "ALL" ||
            (sale.payments.length
              ? sale.payments.some(({ method }) => method === paymentFilter)
              : sale.paymentMethod === paymentFilter))
        );
      }),
    [sales, searchQuery, statusFilter, paymentFilter, dimensions, showAdminFilters],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pageCount);
  const paginatedSales = filtered.slice((currentPage - 1) * 10, currentPage * 10);
  return {
    sales: paginatedSales.map((sale) => ({
      ...sale,
      warehouseName: warehouses.get(warehouseKey(sale)),
    })),
    canViewAll,
    showAdminFilters,
    sellers,
    filterWarehouses: warehouses,
    dimensions,
    updateDimensions: (value: Partial<typeof dimensions>) => {
      setPage(1);
      setDimensions((current) => ({ ...current, ...value }));
    },
    clearFilters: () => {
      setPage(1);
      setSearchQuery("");
      setStatusFilter("ALL");
      setPaymentFilter("ALL");
      setDimensions(emptyDimensions);
    },
    pagination: { page: currentPage, pageCount, total: filtered.length, setPage },
    products: productsQuery.data ?? [],
    catalogState:
      productsQuery.isError || warehousesQuery.isError
        ? ("error" as const)
        : productsQuery.isPending || warehousesQuery.isPending
          ? ("loading" as const)
          : ("ready" as const),
    customers: (customersQuery.data ?? [])
      .filter((customer) => customer.status === "ACTIVO")
      .map((customer) => ({
        id: customer.id,
        name:
          customer.companyName || `${customer.firstName ?? ""} ${customer.lastName ?? ""}`.trim(),
        document: customer.documentNumber,
        creditLimit: 0,
        creditDays: 0,
      })),
    warehouses: warehousesQuery.data ?? [],
    isLoading: salesQuery.isLoading,
    isRefreshing: salesQuery.isFetching && !salesQuery.isLoading,
    searchQuery,
    setSearchQuery: (value: string) => {
      setPage(1);
      setSearchQuery(value);
    },
    paymentFilter,
    setPaymentFilter: (value: "ALL" | SalePaymentMethod) => {
      setPage(1);
      setPaymentFilter(value);
    },
    error: salesQuery.error,
    statusFilter,
    setStatusFilter: (value: "ALL" | SaleStatus) => {
      setPage(1);
      setStatusFilter(value);
    },
    metrics: saleService.calculateMetrics(filtered),
    isPOSOpen,
    setIsPOSOpen,
    isDetailOpen,
    setIsDetailOpen,
    selectedSale,
    isSubmitting: create.isPending || confirm.isPending || dispatch.isPending,
    refresh: () => salesQuery.refetch(),
    handleOpenDetailModal: (sale: SaleReceipt) => {
      setSelectedSale(sale);
      setIsDetailOpen(true);
    },
    handleCreateSale: (input: CreateSaleInput) => create.mutateAsync(input),
    isCreatingCustomer: createCustomer.isPending,
    handleCreateCustomer: async (input: CreateCustomerInput) => {
      const customer = await createCustomer.mutateAsync(input);
      return {
        id: customer.id,
        name:
          customer.companyName || `${customer.firstName ?? ""} ${customer.lastName ?? ""}`.trim(),
        document: customer.documentNumber,
        creditLimit: 0,
        creditDays: 0,
      };
    },
    handleLookupCustomerDocument: customerService.lookupDocument,
    handleConfirmSale: (id: string) => confirm.mutateAsync(id),
    handleDispatchSale: (id: string) => dispatch.mutateAsync(id),
  };
};
