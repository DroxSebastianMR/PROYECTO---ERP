import { Barcode, ChevronDown, RotateCcw, ScanBarcode } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { CategoryMultiSelect } from "@/features/products/components/category-multi-select";
import type { ProductFilterState } from "@/features/products/types/product.types";

interface ProductFilterBarProps {
  filters: ProductFilterState;
  onFilterChange: (filters: ProductFilterState) => void;
  categories: string[];
  shown: number;
  total: number;
}

export const ProductFilterBar = ({
  filters,
  onFilterChange,
  categories,
  shown,
  total,
}: ProductFilterBarProps) => {
  const scannerRef = useRef<HTMLInputElement>(null);
  const hasActiveFilters =
    filters.search !== "" || filters.categories.length > 0 || filters.status !== "ALL";

  return (
    <PanelHeader className="rounded-t-xl border-b-0">
      <div className="w-full sm:w-72">
        <SearchInput
          ref={scannerRef}
          icon={Barcode}
          aria-label="Buscar o escanear un código de barras"
          placeholder="Buscar o pistolear código de barras..."
          value={filters.search}
          onChange={(event) => onFilterChange({ ...filters, search: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
          trailing={
            <Button
              type="button"
              variant="ghost"
              onClick={() => scannerRef.current?.focus()}
              className="size-7 p-0 text-primary"
              title="Activar lector"
              aria-label="Activar lector de código de barras"
            >
              <ScanBarcode className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      </div>
      <CategoryMultiSelect
        categories={categories}
        selectedCategories={filters.categories}
        onChange={(selected) => onFilterChange({ ...filters, categories: selected })}
      />
      <div className="relative w-full sm:w-48">
        <Select
          aria-label="Estado del producto"
          value={filters.status}
          onChange={(event) =>
            onFilterChange({
              ...filters,
              status: event.target.value as ProductFilterState["status"],
            })
          }
          className="h-9 border-line pr-8"
        >
          <option value="ALL">Estado: Todos</option>
          <option value="ACTIVE">Activos</option>
          <option value="INACTIVE">Inactivos</option>
        </Select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-2.5 size-4 text-muted"
          aria-hidden="true"
        />
      </div>
      {hasActiveFilters && (
        <Button
          variant="ghost"
          type="button"
          onClick={() => onFilterChange({ search: "", categories: [], status: "ALL" })}
          className="h-9 gap-1.5 px-2 text-muted"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Limpiar
        </Button>
      )}
      <span role="status" className="text-sm text-muted lg:ml-auto">
        Mostrando {shown} de {total} productos
      </span>
    </PanelHeader>
  );
};
