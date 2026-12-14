import { useNavigate } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { canAccessPath } from "@/lib/access-control";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { TablePagination } from "@/components/ui/table-pagination";
import { Filter, Plus, RefreshCw, RotateCcw, X } from "lucide-react";
import { CustomerDeleteModal } from "@/features/customers/components/customer-delete-modal";
import { CustomerDetailModal } from "@/features/customers/components/customer-detail-modal";
import { CustomerFormModal } from "@/features/customers/components/customer-form-modal";
import { CustomerMetricsView } from "@/features/customers/components/customer-metrics";
import { CustomerTable } from "@/features/customers/components/customer-table";
import { useCustomers } from "@/features/customers/hooks/use-customers";
import { Button } from "@/components/ui/button";
import { MultiSelectFilter } from "@/components/ui/multi-select-filter";
import type {
  CommercialCategory,
  CustomerStatus,
  CustomerType,
} from "@/features/customers/types/customer.types";

const statusFilterLabels: Record<CustomerStatus, string> = {
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
  BLOQUEADO: "Bloqueado",
};
const typeFilterLabels: Record<CustomerType, string> = {
  PERSONA_NATURAL: "Persona natural",
  EMPRESA: "Empresa",
};
const categoryFilterLabels: Record<CommercialCategory, string> = {
  REGULAR: "Regular",
  VIP: "VIP",
  MAYORISTA: "Mayorista",
  MINORISTA: "Minorista",
  CORPORATIVO: "Corporativo",
};
export const CustomersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canManage = user?.role === "ADMIN";
  const {
    customers,
    pagination,
    metrics,
    isLoading,

    // Filtros
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    categoryFilter,
    setCategoryFilter,
    resetFilters,

    // Notificaciones
    notification,
    clearNotification,

    // Modales
    isFormOpen,
    formMode,
    isDetailOpen,
    isDeleteModalOpen,
    selectedCustomer,
    isSubmitting,

    // Handlers
    handleOpenEditModal,
    handleOpenDetailModal,
    handleOpenDeleteModal,
    handleCloseModals,
    handleSaveCustomer,
    handleChangeStatus,
    handleDeleteCustomer,
    handleLookupDocument,
  } = useCustomers();

  if (isLoading) {
    return (
      <div className="space-y-4 p-4 sm:p-[var(--erp-page-gutter)]">
        <div className="flex h-64 items-center justify-center text-sm text-slate-500">
          <RefreshCw className="mr-2 h-4 w-4 animate-spin text-primary" />
          Cargando catálogo de clientes...
        </div>
      </div>
    );
  }

  const hasActiveFilters =
    searchQuery !== "" ||
    statusFilter !== "ALL" ||
    typeFilter !== "ALL" ||
    categoryFilter !== "ALL";

  return (
    <div className="space-y-4 p-4 sm:p-[var(--erp-page-gutter)]">
      {/* Toast Notification Banner */}
      {notification && (
        <div
          className={`animate-in fade-in-0 flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium shadow-sm transition duration-200 ${
            notification.type === "success"
              ? "bg-emerald-600 text-white"
              : notification.type === "error"
                ? "bg-rose-600 text-white"
                : "bg-blue-600 text-white"
          }`}
        >
          <span>{notification.message}</span>
          <button
            onClick={clearNotification}
            aria-label="Cerrar notificación"
            className="ml-4 rounded-lg p-1 transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header Module */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clientes</h1>
          <p className="mt-1 text-sm text-muted">
            Administración del catálogo de clientes, clasificación comercial y trazabilidad de
            operaciones.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canAccessPath(user ?? undefined, PATHS.APP.NEW_CUSTOMER) && (
            <Button
              onClick={() => navigate(PATHS.APP.NEW_CUSTOMER)}
              className="gap-2 bg-primary hover:bg-primary hover:brightness-90"
            >
              <Plus className="h-4 w-4" />
              Nuevo Cliente
            </Button>
          )}
        </div>
      </header>

      {/* Metrics Cards */}
      <section>
        <CustomerMetricsView metrics={metrics} />
      </section>

      {/* Filters and Actions Bar */}
      <Panel className="overflow-visible">
        <PanelHeader className="block border-b-0">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {/* Búsqueda rápida */}
            <div className="sm:col-span-2">
              <SearchInput
                aria-label="Buscar clientes"
                placeholder="Buscar por código, RUC/DNI, cliente, teléfono..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <MultiSelectFilter
              compact
              single
              label="Estado del cliente"
              emptyLabel="Todos los estados"
              items={Object.keys(statusFilterLabels)}
              getItemLabel={(item) => statusFilterLabels[item as CustomerStatus]}
              selectedItems={statusFilter === "ALL" ? [] : [statusFilter]}
              onChange={([item]) => setStatusFilter((item as CustomerStatus | undefined) ?? "ALL")}
              selectedLabel={() =>
                statusFilter === "ALL" ? "Todos los estados" : statusFilterLabels[statusFilter]
              }
              searchPlaceholder="Buscar opción…"
            />
            <MultiSelectFilter
              compact
              single
              label="Tipo de cliente"
              emptyLabel="Todos los tipos"
              items={Object.keys(typeFilterLabels)}
              getItemLabel={(item) => typeFilterLabels[item as CustomerType]}
              selectedItems={typeFilter === "ALL" ? [] : [typeFilter]}
              onChange={([item]) => setTypeFilter((item as CustomerType | undefined) ?? "ALL")}
              selectedLabel={() =>
                typeFilter === "ALL" ? "Todos los tipos" : typeFilterLabels[typeFilter]
              }
              searchPlaceholder="Buscar opción…"
            />
            <MultiSelectFilter
              compact
              single
              label="Categoría comercial"
              emptyLabel="Todas las categorías"
              items={Object.keys(categoryFilterLabels)}
              getItemLabel={(item) => categoryFilterLabels[item as CommercialCategory]}
              selectedItems={categoryFilter === "ALL" ? [] : [categoryFilter]}
              onChange={([item]) =>
                setCategoryFilter((item as CommercialCategory | undefined) ?? "ALL")
              }
              selectedLabel={() =>
                categoryFilter === "ALL"
                  ? "Todas las categorías"
                  : categoryFilterLabels[categoryFilter]
              }
              searchPlaceholder="Buscar opción…"
            />
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <Filter className="h-3.5 w-3.5 text-primary" /> Filtros activos aplicados
              </span>
              <Button
                variant="ghost"
                onClick={resetFilters}
                className="h-8 px-2 text-xs text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="mr-1 h-3.5 w-3.5" /> Limpiar Filtros
              </Button>
            </div>
          )}
        </PanelHeader>
        <p
          role="status"
          className="border-b border-line bg-surface-muted px-4 pb-3 text-sm text-muted"
        >
          Mostrando {customers.length} de {pagination.total} clientes
        </p>
        <CustomerTable
          canManage={canManage}
          customers={customers}
          onView={handleOpenDetailModal}
          onEdit={handleOpenEditModal}
          onChangeStatus={handleChangeStatus}
          onDelete={handleOpenDeleteModal}
        />

        <TablePagination {...pagination} />
      </Panel>

      {/* Formulario Modal (Registro / Edición) */}
      <CustomerFormModal
        isOpen={isFormOpen}
        mode={formMode}
        initialData={selectedCustomer}
        isSubmitting={isSubmitting}
        onClose={handleCloseModals}
        onSubmit={handleSaveCustomer}
        onLookupDocument={handleLookupDocument}
      />

      {/* Ficha del Cliente Modal (Detalle & Historial) */}
      <CustomerDetailModal
        canManage={canManage}
        isOpen={isDetailOpen}
        customer={selectedCustomer}
        onClose={handleCloseModals}
        onChangeStatus={handleChangeStatus}
        onEdit={(cust) => {
          handleCloseModals();
          handleOpenEditModal(cust);
        }}
      />

      {/* Confirmación / Bloqueo de Eliminación Modal */}
      <CustomerDeleteModal
        isOpen={isDeleteModalOpen}
        customer={selectedCustomer}
        isSubmitting={isSubmitting}
        onClose={handleCloseModals}
        onConfirmDelete={handleDeleteCustomer}
        onChangeStatus={handleChangeStatus}
      />
    </div>
  );
};
