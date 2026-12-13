import { useUrlSection } from "@/app/router/hooks/use-url-section";
import { useState } from "react";
import { ArrowLeftRight, DoorOpen, LockKeyholeOpen } from "lucide-react";
import { CashMovementsTab } from "@/features/cash/components/cash-movements-tab";
import { CashSessionTab } from "@/features/cash/components/cash-session-tab";
import { useCash } from "@/features/cash/hooks/use-cash";
import { cashDrawerService } from "@/features/sales/services/cash-drawer.service";
import { Badge } from "@/components/ui/badge";
import { SectionNav } from "@/components/ui/section-nav";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type CashTab = "movements" | "session";

const tabs: Array<{ id: CashTab; label: string; icon: typeof LockKeyholeOpen }> = [
  { id: "movements", label: "Movimientos", icon: ArrowLeftRight },
  { id: "session", label: "Apertura y cierre", icon: LockKeyholeOpen },
];

export const CashPage = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useUrlSection<CashTab>(
    tabs[0].id,
    tabs.map(({ id }) => id),
  );
  const [isOpeningDrawer, setIsOpeningDrawer] = useState(false);
  const cash = useCash();

  const openDrawer = async () => {
    setIsOpeningDrawer(true);
    const result = await cashDrawerService.openManually();
    setIsOpeningDrawer(false);
    if (result.status === "unavailable")
      toast.error("No se pudo comunicar con la impresora térmica local.");
    if (result.status === "skipped")
      toast.warning("La integración con la gaveta no está habilitada en esta computadora.");
  };

  if (cash.isLoading) return <CashLoadingState />;

  return (
    <div className="min-w-0 p-4 sm:p-[var(--erp-page-gutter)]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Caja</h1>
            <Badge variant={cash.current ? "success" : "secondary"}>
              {cash.current ? "Caja abierta" : "Caja cerrada"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            Control de apertura, movimientos y cierre diario de caja.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={!cash.current || isOpeningDrawer}
          onClick={() => void openDrawer()}
          className="h-9 gap-2 border-line bg-surface text-ink hover:bg-surface-muted"
        >
          <DoorOpen className="size-4" aria-hidden="true" />
          {isOpeningDrawer ? "Abriendo gaveta..." : "Abrir gaveta"}
        </Button>
      </header>
      <SectionNav
        label="Secciones de Caja"
        items={tabs}
        active={activeTab}
        onChange={setActiveTab}
      />
      {activeTab === "movements" && (
        <CashMovementsTab
          current={cash.current ?? null}
          movements={cash.movements}
          isSaving={cash.isSaving}
          onCreate={cash.createMovement}
        />
      )}
      {activeTab === "session" && (
        <CashSessionTab
          current={cash.current ?? null}
          registers={cash.registers}
          history={cash.history}
          isSaving={cash.isSaving}
          onOpen={cash.open}
          onClose={cash.close}
        />
      )}
    </div>
  );
};

const CashLoadingState = () => (
  <div className="animate-pulse p-4 sm:p-[var(--erp-page-gutter)]">
    <div className="h-32 rounded-2xl bg-primary-soft" />
    <div className="mt-6 h-11 w-80 rounded-xl bg-surface-muted" />
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="h-96 rounded-xl border border-line bg-surface" />
      <div className="h-96 rounded-xl border border-line bg-surface" />
    </div>
  </div>
);
