import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { productService } from "@/features/products/services/product.service";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "@/features/products/types/product.types";
import { httpClient } from "@/lib/api/http-client";

const categoriesKey = ["catalog-master", "categories"] as const;
const unitsKey = ["products", "measurement-units"] as const;

export function useProductEditor(enabled = true) {
  const client = useQueryClient();
  const categories = useQuery({
    queryKey: categoriesKey,
    queryFn: () => httpClient<{ name: string; isActive: boolean }[]>("/products/categories"),
    enabled,
  });
  const units = useQuery({
    queryKey: unitsKey,
    queryFn: productService.getMeasurementUnits,
    enabled,
  });
  const save = useMutation({
    mutationFn: (input: CreateProductInput | UpdateProductInput) =>
      "id" in input ? productService.updateProduct(input) : productService.createProduct(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["products"] });
      void client.invalidateQueries({ queryKey: categoriesKey });
    },
  });
  const createUnit = useMutation({
    mutationFn: productService.createMeasurementUnit,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: unitsKey });
      void client.invalidateQueries({ queryKey: ["catalog-master", "measurement-units"] });
    },
  });

  return {
    categories: (categories.data ?? []).filter(({ isActive }) => isActive).map(({ name }) => name),
    measurementUnits: units.data ?? [],
    isLoading: categories.isLoading || units.isLoading,
    error: categories.error ?? units.error,
    isSubmitting: save.isPending,
    handleSaveProduct: async (input: CreateProductInput | UpdateProductInput) => {
      await save.mutateAsync(input);
    },
    handleCreateMeasurementUnit: createUnit.mutateAsync,
  };
}
