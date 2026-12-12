import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { SaleSummaryCard } from "@/features/sales/components/sale-summary-card";
import type { SaleReceipt } from "@/features/sales/types/sale.types";

type SaleDetailSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  sale: SaleReceipt | null;
  onPrint: (sale: SaleReceipt) => void;
  onConfirm: (id: string) => Promise<unknown>;
  isSubmitting: boolean;
};

export const SaleDetailSheet = ({
  isOpen,
  onClose,
  sale,
  onPrint,
  onConfirm,
  isSubmitting,
}: SaleDetailSheetProps) => {
  if (!sale) return null;
  return (
    <DetailSheet
      open={isOpen}
      onClose={onClose}
      title="Detalle de venta"
      titleAside={
        <span className="rounded-md border border-line bg-surface-muted px-2 py-1 font-mono text-xs">
          {sale.number}
        </span>
      }
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} className="h-9 border-line">
            Cerrar
          </Button>
          <div className="flex flex-wrap gap-2">
            {sale.status === "DRAFT" && (
              <Button
                type="button"
                onClick={() => void onConfirm(sale.id)}
                disabled={isSubmitting}
                className="h-9"
              >
                Vender y cobrar
              </Button>
            )}
            <Button
              type="button"
              onClick={() => onPrint(sale)}
              className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
            >
              <Printer className="size-4" aria-hidden="true" />
              Imprimir ticket
            </Button>
          </div>
        </>
      }
    >
      <SaleSummaryCard sale={sale} />
    </DetailSheet>
  );
};
