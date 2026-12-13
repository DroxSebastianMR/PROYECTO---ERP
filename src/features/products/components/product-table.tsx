import { RecordCode } from "@/components/ui/record-code";
import { Edit3, Eye, Power, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { RowActions } from "@/components/ui/row-actions";
import { ProductStatusBadge } from "./product-status-badge";
import type { Product } from "@/features/products/types/product.types";

interface ProductTableProps {
  products: Product[];
  onView: (product: Product) => void;
  onEdit?: (product: Product) => void;
  onToggleStatus?: (product: Product) => void;
  onDelete?: (product: Product) => void;
}

const price = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export const ProductTable = ({
  products,
  onView,
  onEdit,
  onToggleStatus,
  onDelete,
}: ProductTableProps) => (
  <DataTable
    label="Catálogo de productos"
    rows={products}
    rowKey={(product) => product.id}
    className="min-w-[720px]"
    emptyMessage="No se encontraron productos. Ajusta los filtros o agrega un producto al catálogo."
    columns={[
      {
        label: "SKU",
        className: "whitespace-nowrap",
        render: (product) => <RecordCode>{product.sku}</RecordCode>,
      },
      {
        label: "Producto",
        render: (product) => (
          <>
            <p className="font-semibold text-ink">{product.name}</p>
            {product.description && (
              <p className="max-w-lg truncate text-muted" title={product.description}>
                {product.description}
              </p>
            )}
          </>
        ),
      },
      {
        label: "Categoría",
        render: (product) => (
          <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
            {product.category}
          </Badge>
        ),
      },
      { label: "Unidad", render: (product) => product.unit },
      {
        label: "P. venta",
        align: "right",
        className: "whitespace-nowrap font-numeric font-medium",
        render: (product) => price.format(product.salePrice),
      },
      { label: "Estado", render: (product) => <ProductStatusBadge product={product} /> },
      {
        label: "Acciones",
        align: "right",
        className: "py-2",
        render: (product) => (
          <RowActions
            label={"Acciones de " + product.name}
            actions={[
              {
                label: "Ver detalle",
                icon: Eye,
                primary: true,
                inline: true,
                onSelect: () => onView(product),
              },
              ...(onEdit
                ? [{ label: "Editar", icon: Edit3, inline: true, onSelect: () => onEdit(product) }]
                : []),
              ...(onToggleStatus
                ? [
                    {
                      label: product.isActive ? "Desactivar" : "Activar",
                      icon: Power,
                      onSelect: () => onToggleStatus(product),
                    },
                  ]
                : []),
              ...(onDelete
                ? [
                    {
                      label: "Eliminar",
                      icon: Trash2,
                      onSelect: () => onDelete(product),
                      destructive: true,
                    },
                  ]
                : []),
            ]}
          />
        ),
      },
    ]}
  />
);
