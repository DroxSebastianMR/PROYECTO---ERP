import { useProductEditor } from "@/features/products/hooks/use-product-editor";
import { PATHS } from "@/app/router/constants/paths";
import { can } from "@/lib/access-control";
import type { Product } from "@/features/products/types/product.types";
import { ModuleHeader } from "@/components/ui/module-header";
import { RefreshCw, Plus } from "lucide-react";
import {
  generatePath,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { CatalogMasterTab } from "@/features/products/components/catalog-master-tab";
import { useProducts } from "@/features/products/hooks/use-products";
import { ProductMetricsSummary } from "@/features/products/components/product-metrics-summary";
import { ProductFilterBar } from "@/features/products/components/product-filter-bar";
import { ProductTable } from "@/features/products/components/product-table";
import { ProductForm } from "@/features/products/components/product-form";
import { ProductDetailModal } from "@/features/products/components/product-detail-modal";
import { Panel } from "@/components/ui/panel";
import { TablePagination } from "@/components/ui/table-pagination";
import { SectionNav } from "@/components/ui/section-nav";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { getProductNavigation } from "./product-navigation";

export const ProductsPage = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const { productId } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const editor = useProductEditor(Boolean(productId));
  const canManage = can(user ?? undefined, "products.catalog.manage");
  const {
    products,
    allProducts,
    isLoading,
    error,
    filters,
    setFilters,
    categories,
    metrics,
    pagination,
    // Modals
    isDetailOpen,
    setIsDetailOpen,
    selectedProduct,
    isDeleteOpen,
    setIsDeleteOpen,
    deletingProduct,
    isSubmitting,
    // Actions
    handleOpenDetailModal,
    handleOpenDeleteModal,
    handleToggleStatus,
    handleDeleteProduct,
  } = useProducts();

  const { tabs, current } = getProductNavigation(
    user ?? undefined,
    params.get("section") ?? params.get("seccion"),
  );
  const currentTab =
    productId && tabs.some(({ id }) => id === "products") ? "products" : current?.id;
  const editingProduct = productId ? allProducts.find(({ id }) => id === productId) : undefined;
  const closeEditor = () => navigate({ pathname: PATHS.APP.PRODUCTS, search }, { replace: true });
  const openEditor = (product: Product) => {
    setIsDetailOpen(false);
    navigate({ pathname: generatePath(PATHS.APP.EDIT_PRODUCT, { productId: product.id }), search });
  };
  if (productId && !isLoading && !error && !editingProduct) {
    return <Navigate to={{ pathname: PATHS.APP.PRODUCTS, search }} replace />;
  }

  return (
    <div className="p-4 sm:p-[var(--erp-page-gutter)]">
      <ModuleHeader title="Productos" description="Catálogo y control de inventario.">
        {currentTab === "products" && canManage && (
          <Button
            onClick={() => navigate({ pathname: PATHS.APP.NEW_PRODUCT, search })}
            className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Nuevo producto
          </Button>
        )}
      </ModuleHeader>
      {currentTab && (
        <SectionNav
          label="Secciones de productos"
          items={tabs}
          active={currentTab}
          onChange={(id) =>
            setParams((previous) => {
              const next = new URLSearchParams(previous);
              next.delete("seccion");
              if (id === "products") next.delete("section");
              else next.set("section", id);
              return next;
            })
          }
        />
      )}

      {currentTab === "categories" && <CatalogMasterTab key="categories" type="categories" />}
      {currentTab === "units" && <CatalogMasterTab key="units" type="measurement-units" />}

      {currentTab === "products" && (
        <div className="mt-4 space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-line bg-surface p-4 text-sm text-danger"
            >
              {error}
            </p>
          )}
          {isLoading ? (
            <p role="status" className="flex items-center gap-2 py-8 text-sm text-muted">
              <RefreshCw className="size-4 animate-spin text-primary" aria-hidden="true" />
              Cargando catálogo de productos…
            </p>
          ) : (
            <>
              <ProductMetricsSummary metrics={metrics} />
              <Panel className="overflow-visible">
                <ProductFilterBar
                  filters={filters}
                  onFilterChange={setFilters}
                  categories={categories}
                  shown={products.length}
                  total={pagination.total}
                />
                <ProductTable
                  products={products}
                  onView={handleOpenDetailModal}
                  onEdit={canManage ? openEditor : undefined}
                  onToggleStatus={canManage ? handleToggleStatus : undefined}
                  onDelete={canManage ? handleOpenDeleteModal : undefined}
                />
                <TablePagination {...pagination} />
              </Panel>
            </>
          )}
        </div>
      )}

      {productId && editor.error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {editor.error.message}
        </p>
      )}
      {editingProduct && !editor.isLoading && !editor.error && (
        <ProductForm
          key={editingProduct.id}
          product={editingProduct}
          onClose={closeEditor}
          onSubmit={async (input) => {
            await editor.handleSaveProduct(input);
            closeEditor();
          }}
          categories={editor.categories}
          measurementUnits={editor.measurementUnits}
          onCreateMeasurementUnit={editor.handleCreateMeasurementUnit}
          isSubmitting={editor.isSubmitting}
        />
      )}

      {/* Modal 2: Product Detail Modal */}
      <ProductDetailModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        product={selectedProduct}
        onEdit={canManage ? openEditor : undefined}
      />

      {/* Modal 3: Delete Confirmation Modal */}
      <Dialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Eliminar Producto"
        description="El sistema conservará el historial operativo cuando sea necesario."
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Si el producto no tiene operaciones, se eliminará permanentemente. Si tiene historial,
            se desactivará y dejará de estar disponible en ventas y compras. Producto:{" "}
            <strong className="text-slate-900">{deletingProduct?.name}</strong> (
            {deletingProduct?.sku}) del catálogo ERP.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setIsDeleteOpen(false)} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button
              variant="default"
              onClick={handleDeleteProduct}
              disabled={isSubmitting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isSubmitting ? "Eliminando..." : "Sí, Eliminar"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
