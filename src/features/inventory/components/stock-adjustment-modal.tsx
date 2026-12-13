import { useId, useState, type FormEvent } from "react";
import { AlertTriangle } from "lucide-react";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { Select } from "@/components/ui/select";
import type {
  WarehouseStockItem,
  StockAdjustmentInput,
  MovementType,
} from "@/features/inventory/types/inventory.types";

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  stockItem: WarehouseStockItem | null;
  onSubmit: (input: StockAdjustmentInput) => Promise<void>;
  isSubmitting: boolean;
}

export const StockAdjustmentModal = ({
  isOpen,
  onClose,
  stockItem,
  onSubmit,
  isSubmitting,
}: StockAdjustmentModalProps) => {
  const toast = useToast();
  const formId = useId();
  const [type, setType] = useState<MovementType>("IN");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");

  if (!stockItem || !isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const qtyNum = parseFloat(quantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      toast.warning("Ingresa una cantidad válida mayor a 0.");
      return;
    }

    try {
      await onSubmit({
        productId: stockItem.productId,
        warehouseId: stockItem.warehouseId,
        type,
        quantity: qtyNum,
        reason: reason.trim() || `Ajuste manual (${type}) registrado por operador`,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el ajuste.");
    }
  };

  return (
    <DetailSheet
      open={isOpen}
      onClose={onClose}
      dismissible={!isSubmitting}
      title="Ajuste de inventario"
      footer={
        <div className="ml-auto flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="bg-primary hover:bg-primary-deep"
          >
            {isSubmitting ? "Guardando..." : "Confirmar Ajuste"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg border border-line bg-surface p-3 text-sm">
          <p className="mb-1 font-semibold">{stockItem.productName}</p>
          <p className="mb-2 text-muted">{stockItem.warehouseName}</p>
          <div className="flex justify-between text-xs font-medium text-slate-500">
            <span>SKU: {stockItem.sku}</span>
            <span>
              Stock Actual:{" "}
              <strong>
                {stockItem.quantity} {stockItem.unit}
              </strong>
            </span>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Tipo de Movimiento
          </label>
          <Select value={type} onChange={(e) => setType(e.target.value as MovementType)}>
            <option value="IN">ENTRADA (+) - Ingreso por compra / devolución</option>
            <option value="OUT">SALIDA (-) - Salida por merma / daño / consumo</option>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Cantidad ({stockItem.unit}) <span className="text-red-500">*</span>
          </label>
          <Input
            type="number"
            step="1"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Motivo / Referencia
          </label>
          <Input
            placeholder="Ej. Ingreso por inventario físico mensual"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
          <AlertTriangle className="mr-1 inline h-4 w-4" />
          Cada ajuste genera un movimiento trazable en el Kardex.
        </div>
      </form>
    </DetailSheet>
  );
};
