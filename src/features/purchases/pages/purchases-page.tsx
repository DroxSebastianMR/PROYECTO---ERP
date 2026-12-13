import { useUrlSection } from "@/app/router/hooks/use-url-section";
import { ModuleHeader } from "@/components/ui/module-header";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { TablePagination } from "@/components/ui/table-pagination";
import { SectionNav } from "@/components/ui/section-nav";
import { Building2, Plus, RefreshCw, RotateCcw, ShoppingCart } from "lucide-react";
import { usePurchases } from "@/features/purchases/hooks/use-purchases";
import { PurchaseMetrics } from "@/features/purchases/components/purchase-metrics";
import { PurchaseTable } from "@/features/purchases/components/purchase-table";
import { PurchaseFormModal } from "@/features/purchases/components/purchase-form-modal";
import { PurchaseDetailModal } from "@/features/purchases/components/purchase-detail-modal";
import { PurchaseEditModal } from "@/features/purchases/components/purchase-edit-modal";
import { SupplierMasterTab } from "@/features/purchases/components/supplier-master-tab";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { PurchaseStatus } from "@/features/purchases/types/purchase.types";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { can } from "@/lib/access-control";

const purchaseTabs = [
  { id: "purchases", label: "Compras", icon: ShoppingCart, permission: "purchases.orders.access" },
  {
    id: "suppliers",
    label: "Proveedores",
    icon: Building2,
    permission: "purchases.suppliers.access",
  },
] as const;

export const PurchasesPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useUrlSection("purchases", ["purchases", "suppliers"]);
  const {
    purchases,
    products,
    suppliers,
    warehouses,
    isLoading,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    metrics,
    pagination,
    // Modals
    isFormOpen,
    setIsFormOpen,
    isDetailOpen,
    setIsDetailOpen,
    isEditOpen,
    setIsEditOpen,
    selectedPurchase,
    isSubmitting,
    handleOpenDetailModal,
    handleSavePurchase,
    handleOrderPurchase,
    handleReceivePurchase,
    handleUpdatePurchase,
  } = usePurchases();

  if (isLoading) {
    return (
      <div className="space-y-4 p-4 sm:p-[var(--cloud-page-gutter)]">
        <div className="flex h-64 items-center justify-center text-sm text-slate-500">
          <RefreshCw className="mr-2 h-4 w-4 animate-spin text-primary" />
          Cargando módulo de compras...
        </div>
      </div>
    );
  }

  const visibleTabs = purchaseTabs.filter(({ permission }) => can(user ?? undefined, permission));
  const selectedTab = visibleTabs.find(({ id }) => id === activeTab)?.id ?? visibleTabs[0]?.id;

  return (
    <div className="space-y-4 p-4 sm:p-[var(--cloud-page-gutter)]">
      {/* Header */}
      <ModuleHeader
        title="Compras"
        description="Órdenes de compra a proveedores, costos e ingreso automático de mercadería."
      >
        {selectedTab === "purchases" && can(user ?? undefined, "purchases.orders.manage") && (
          <Button
            onClick={() => setIsFormOpen(true)}
            className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
          >
            <Plus className="h-4 w-4" />
            Nueva compra
          </Button>
        )}
      </ModuleHeader>

      {selectedTab && (
        <SectionNav
          label="Secciones de compras"
          active={selectedTab}
          onChange={setActiveTab}
          items={visibleTabs}
        />
      )}

      {selectedTab === "suppliers" ? (
        <SupplierMasterTab />
      ) : (
        selectedTab === "purchases" && (
          <>
            {/* Metrics */}
            <section className="mt-4">
              <PurchaseMetrics metrics={metrics} />
            </section>

            {/* Filter and Action Bar */}
            <Panel>
              <PanelHeader className="justify-between border-b-0">
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <div className="w-full sm:w-72">
                    <SearchInput
                      aria-label="Buscar compras"
                      placeholder="Buscar por N° orden, proveedor..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="w-full sm:w-48">
                    <Select
                      className="h-9 border-line bg-surface"
                      aria-label="Estado"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as "ALL" | PurchaseStatus)}
                    >
                      <option value="ALL">Todos los Estados</option>
                      <option value="ORDERED">Comprada</option>
                      <option value="RECEIVED">Recepcionado</option>
                    </Select>
                  </div>

                  {(searchQuery || statusFilter !== "ALL") && (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setSearchQuery("");
                        setStatusFilter("ALL");
                      }}
                      className="h-10 px-3 text-slate-600 hover:text-slate-900"
                    >
                      <RotateCcw className="mr-1 h-4 w-4" /> Limpiar
                    </Button>
                  )}
                </div>

                <span role="status" className="text-sm text-muted sm:ml-auto">
                  Mostrando {purchases.length} de {pagination.total} compras
                </span>
              </PanelHeader>
              <PurchaseTable
                purchases={purchases}
                onView={handleOpenDetailModal}
                onEdit={(purchase) => {
                  handleOpenDetailModal(purchase);
                  setIsDetailOpen(false);
                  setIsEditOpen(true);
                }}
              />
              <TablePagination {...pagination} />
            </Panel>

            {/* Form Modal */}
            <PurchaseFormModal
              isOpen={isFormOpen}
              onClose={() => setIsFormOpen(false)}
              onSubmit={handleSavePurchase}
              isSubmitting={isSubmitting}
              products={products}
              suppliers={suppliers}
              warehouses={warehouses}
            />

            {/* Detail & Reception Modal */}
            <PurchaseDetailModal
              isOpen={isDetailOpen}
              onClose={() => setIsDetailOpen(false)}
              purchase={selectedPurchase}
              onOrder={handleOrderPurchase}
              onReceive={handleReceivePurchase}
              onEdit={() => {
                setIsDetailOpen(false);
                setIsEditOpen(true);
              }}
              isSubmitting={isSubmitting}
            />
            <PurchaseEditModal
              isOpen={isEditOpen}
              onClose={() => setIsEditOpen(false)}
              purchase={selectedPurchase}
              suppliers={suppliers}
              isSubmitting={isSubmitting}
              onSubmit={handleUpdatePurchase}
            />
          </>
        )
      )}
    </div>
  );
};
