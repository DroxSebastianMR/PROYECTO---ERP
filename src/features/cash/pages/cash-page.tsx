import { SectionNav } from "@/components/ui/section-nav";
import { useState } from "react";
import { ArrowLeftRight, ReceiptText } from "lucide-react";
import { CashMovementsTab } from "@/features/cash/components/cash-movements-tab";
import { CloudCashOpenings } from "@/features/cash/components/cloud-cash-openings";
import { useCash } from "@/features/cash/hooks/use-cash";

type CashTab = "openings" | "movements";

const tabs: Array<{ id: CashTab; label: string; icon: typeof ReceiptText }> = [
  { id: "openings", label: "Aperturas recibidas", icon: ReceiptText },
  { id: "movements", label: "Movimientos", icon: ArrowLeftRight },
];

export const CashPage = () => {
  const [activeTab, setActiveTab] = useState<CashTab>("openings");
  const cash = useCash();

  if (cash.isLoading && activeTab !== "openings") return <CashLoadingState />;

  return (
    <div className="min-w-0 p-4 sm:p-[var(--cloud-page-gutter)]">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Caja</h1>
        <p className="mt-1 text-sm text-muted">Control de aperturas sincronizadas.</p>
      </header>
      <SectionNav
        label="Secciones de Caja"
        items={tabs}
        active={activeTab}
        onChange={setActiveTab}
      />
      {activeTab === "openings" && <CloudCashOpenings />}
      {activeTab === "movements" && (
        <CashMovementsTab
          current={cash.current ?? null}
          movements={cash.movements}
          isSaving={cash.isSaving}
          onCreate={cash.createMovement}
        />
      )}
    </div>
  );
};

const CashLoadingState = () => (
  <div className="mx-auto max-w-[1480px] animate-pulse p-4 sm:p-[var(--cloud-page-gutter)] lg:p-7">
    <div className="h-32 rounded-2xl bg-blue-50" />
    <div className="mt-6 h-11 w-80 rounded-xl bg-slate-100" />
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="h-96 rounded-xl border border-slate-200 bg-white" />
      <div className="h-96 rounded-xl border border-slate-200 bg-white" />
    </div>
  </div>
);
