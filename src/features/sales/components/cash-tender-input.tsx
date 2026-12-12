import { Input } from "@/components/ui/input";

const money = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

interface CashTenderInputProps {
  dueAmount: number;
  received: string;
  onChange: (value: string) => void;
  showChange?: boolean;
}

export const CashChangeSummary = ({ dueAmount, received }: Pick<CashTenderInputProps, "dueAmount" | "received">) => (
  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
    <span className="text-xs font-medium uppercase tracking-wide">Vuelto estimado</span>
    <strong className="whitespace-nowrap text-base tabular-nums">{money.format(Math.max(0, (Number(received) || 0) - dueAmount))}</strong>
  </div>
);

export const CashTenderInput = ({ dueAmount, received, onChange, showChange = true }: CashTenderInputProps) => {
  const receivedAmount = Number(received) || 0;

  return (
    <div className="min-w-0">
      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted">Efectivo recibido (S/)</span>
        <Input value={received} onChange={(event) => onChange(event.target.value)} inputMode="decimal" type="number" min="0" step="0.01" placeholder="0.00" className="h-9 border-line tabular-nums" />
      </label>
      {showChange && <CashChangeSummary dueAmount={dueAmount} received={received} />}
      {receivedAmount > 0 && receivedAmount < dueAmount && <p className="mt-1 text-xs text-amber-700">Faltan {money.format(dueAmount - receivedAmount)}; es solo una referencia.</p>}
    </div>
  );
};
