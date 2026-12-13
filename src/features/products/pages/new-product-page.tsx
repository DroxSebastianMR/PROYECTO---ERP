import { useLocation, useNavigate } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";
import { ProductForm } from "@/features/products/components/product-form";
import { useProductEditor } from "@/features/products/hooks/use-product-editor";

export function NewProductPage() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const {
    categories,
    measurementUnits,
    isLoading,
    error,
    isSubmitting,
    handleSaveProduct,
    handleCreateMeasurementUnit,
  } = useProductEditor();
  const back = () => navigate({ pathname: PATHS.APP.PRODUCTS, search }, { replace: true });

  return (
    <div className="p-4 sm:p-[var(--cloud-page-gutter)]">
      {isLoading ? (
        <p role="status" className="text-sm text-muted">
          Cargando catálogo…
        </p>
      ) : error ? (
        <p role="alert" className="text-sm text-danger">
          {error.message}
        </p>
      ) : (
        <ProductForm
          categories={categories}
          measurementUnits={measurementUnits}
          onCreateMeasurementUnit={handleCreateMeasurementUnit}
          isSubmitting={isSubmitting}
          onClose={back}
          onSubmit={async (input) => {
            await handleSaveProduct(input);
            back();
          }}
        />
      )}
    </div>
  );
}
