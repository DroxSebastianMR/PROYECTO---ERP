import { downloadCashDayReport } from "@/features/cash/services/cash-day-report.service";
import { useState, type FormEvent, type ReactNode } from "react";
import { ChevronDown, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, type InputProps } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import {
  CashSessionHistory,
  CashTurnStatus,
} from "@/features/cash/components/cash-session-history";
import type { CashRegister, CashSession, CurrentCash } from "@/features/cash/types/cash.types";
import { dateTime, money } from "@/features/cash/utils/cash-session-display";

type CashSessionTabProps = {
  current: CurrentCash;
  registers: CashRegister[];
  history: CashSession[];
  isSaving: boolean;
  onOpen: (input: {
    cashRegisterId: string;
    openingAmount: number;
    notes?: string;
  }) => Promise<unknown>;
  onClose: (input: { countedAmount: number; notes?: string }) => Promise<CashSession>;
};

const fieldClass = "h-9 border-line bg-surface";

export const CashSessionTab = ({
  current,
  registers,
  history,
  isSaving,
  onOpen,
  onClose,
}: CashSessionTabProps) => {
  const toast = useToast();
  const [registerId, setRegisterId] = useState("");
  const [openingAmount, setOpeningAmount] = useState("");
  const [countedAmount, setCountedAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [closedSession, setClosedSession] = useState<CashSession | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const selectedRegister = registers.find((register) => register.id === registerId) ?? registers[0];
  const lastClosed = history.reduce<CashSession | undefined>((latest, turn) => {
    if (!turn.closedAt || turn.status !== "CLOSED") return latest;
    return !latest?.closedAt || Date.parse(turn.closedAt) > Date.parse(latest.closedAt)
      ? turn
      : latest;
  }, undefined);
  const expected = current?.summary.expectedAmount ?? 0;
  const difference = Math.round((Number(countedAmount) - expected) * 100) / 100;
  const differenceClass =
    difference < 0 ? "text-danger" : difference > 0 ? "text-amber-700" : "text-emerald-700";

  const open = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedRegister || isSaving) return;
    try {
      await onOpen({
        cashRegisterId: selectedRegister.id,
        openingAmount: Number(openingAmount),
        notes: notes.trim() || undefined,
      });
      setOpeningAmount("");
      setNotes("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo abrir la caja.");
    }
  };

  const confirmClose = async () => {
    if (!current || isSaving) return;
    try {
      const closed = await onClose({
        countedAmount: Number(countedAmount),
        notes: notes.trim() || undefined,
      });
      setClosedSession(closed);
      setCountedAmount("");
      setNotes("");
      setIsCloseConfirmOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cerrar la caja.");
    }
  };

  return (
    <div className="mt-4 space-y-4">
      <section
        aria-label={current ? "Cierre de caja" : "Apertura de caja"}
        className="grid gap-4 lg:grid-cols-12"
      >
        <Panel className="flex flex-col lg:col-span-7">
          <PanelHeader className="justify-between">
            <h2 className="text-base font-semibold">
              {current ? "Cierre de caja" : "Nueva apertura de caja"}
            </h2>
            <span className="text-xs text-muted">Turno local · POS</span>
          </PanelHeader>
          {current ? (
            <form
              className="flex flex-1 flex-col justify-between gap-3 p-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (isSaving) return;
                if (difference !== 0 && !notes.trim()) {
                  toast.error("Indica el motivo de la diferencia.");
                  return;
                }
                setIsCloseConfirmOpen(true);
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Amount label="Efectivo esperado" value={money(expected)} />
                <AmountField
                  label="Efectivo contado"
                  min="0"
                  required
                  value={countedAmount}
                  onChange={(event) => setCountedAmount(event.target.value)}
                />
              </div>
              {countedAmount !== "" && (
                <p
                  className={`flex justify-between rounded-lg bg-surface-muted px-3 py-2 text-sm ${differenceClass}`}
                >
                  <span>Diferencia</span>
                  <strong className="tabular-nums">{money(difference)}</strong>
                </p>
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <Field
                  label={
                    countedAmount !== "" && difference !== 0
                      ? "Motivo de la diferencia"
                      : "Observaciones"
                  }
                >
                  <Input
                    className={fieldClass}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    required={countedAmount !== "" && difference !== 0}
                    placeholder="Escribe una observación de cierre"
                  />
                </Field>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-9 shrink-0 gap-2 bg-primary hover:bg-primary hover:brightness-90"
                >
                  <LockKeyhole className="size-4" aria-hidden="true" />
                  Cerrar caja
                </Button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(event) => void open(event)}
              className="flex flex-1 flex-col justify-between gap-3 p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Caja">
                  <div className="relative">
                    <Select
                      className={`${fieldClass} pr-8`}
                      value={selectedRegister?.id ?? ""}
                      onChange={(event) => setRegisterId(event.target.value)}
                      required
                      disabled={!registers.length || isSaving}
                    >
                      {!registers.length && <option value="">Sin cajas disponibles</option>}
                      {registers.map((register) => (
                        <option key={register.id} value={register.id}>
                          {register.name}
                        </option>
                      ))}
                    </Select>
                    <ChevronDown
                      className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-muted"
                      aria-hidden="true"
                    />
                  </div>
                </Field>
                <AmountField
                  label="Monto inicial"
                  min="0.01"
                  max="9999999999.99"
                  required
                  value={openingAmount}
                  onChange={(event) => setOpeningAmount(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <Field label="Observaciones">
                  <Input
                    className={fieldClass}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Opcional (ej. fondo de sencillo inicial)"
                  />
                </Field>
                <Button
                  type="submit"
                  disabled={!selectedRegister || isSaving}
                  className="h-9 shrink-0 gap-2 bg-primary hover:bg-primary hover:brightness-90"
                >
                  <LockKeyholeOpen className="size-4" aria-hidden="true" />
                  {isSaving ? "Abriendo…" : "Abrir caja"}
                </Button>
              </div>
            </form>
          )}
        </Panel>

        <Panel className="flex flex-col lg:col-span-5">
          <PanelHeader className="justify-between">
            <h2 className="text-base font-semibold">
              {current ? "Turno actual" : "Último turno cerrado"}
            </h2>
            {current ? (
              <CashTurnStatus turn={current.session} />
            ) : (
              lastClosed && <CashTurnStatus turn={lastClosed} />
            )}
          </PanelHeader>
          {current ? (
            <>
              <div className="grid flex-1 grid-cols-2 content-center gap-3 p-4">
                <Amount label="Monto inicial" value={money(current.summary.openingAmount)} />
                <Amount label="Ingresos en efectivo" value={money(current.summary.cashIncome)} />
                <Amount label="Ingresos digitales" value={money(current.summary.digitalIncome)} />
                <Amount label="Egresos" value={money(current.summary.expenses)} />
              </div>
              <TurnFooter
                date={current.session.openedAt}
                name={current.session.openedBy.fullName}
              />
            </>
          ) : lastClosed ? (
            <>
              <div className="grid flex-1 grid-cols-2 content-center gap-3 p-4">
                <Amount
                  label="Cierre anterior"
                  value={lastClosed.closingAmount == null ? "—" : money(lastClosed.closingAmount)}
                />
                <Amount
                  label="Diferencia"
                  value={lastClosed.difference == null ? "—" : money(lastClosed.difference)}
                />
              </div>
              <TurnFooter
                date={lastClosed.closedAt}
                name={lastClosed.closedBy?.fullName ?? lastClosed.openedBy.fullName}
              />
            </>
          ) : (
            <p className="grid flex-1 place-items-center p-6 text-sm text-muted">
              Aún no hay turnos cerrados.
            </p>
          )}
        </Panel>
      </section>

      <CashSessionHistory history={history} />

      <Dialog
        isOpen={Boolean(closedSession)}
        onClose={() => {
          if (!isDownloading) setClosedSession(null);
        }}
        title="Caja cerrada"
        description="¿Quieres descargar el reporte del día con ventas, productos y movimientos de caja?"
        maxWidth="md"
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isDownloading}
            onClick={() => setClosedSession(null)}
          >
            Ahora no
          </Button>
          <Button
            type="button"
            className="bg-primary hover:bg-primary-deep"
            disabled={isDownloading}
            onClick={async () => {
              if (!closedSession || isDownloading) return;
              setIsDownloading(true);
              try {
                await downloadCashDayReport(closedSession);
                setClosedSession(null);
              } catch {
                toast.error(
                  "La caja quedó cerrada. No se pudo descargar el reporte; puedes reintentar.",
                );
              } finally {
                setIsDownloading(false);
              }
            }}
          >
            {isDownloading ? "Preparando reporte…" : "Descargar Excel"}
          </Button>
        </div>
      </Dialog>

      {current && (
        <Dialog
          isOpen={isCloseConfirmOpen}
          onClose={() => setIsCloseConfirmOpen(false)}
          title="Confirmar cierre de caja"
          description="Esta acción cerrará el turno y bloqueará nuevos movimientos."
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-line bg-surface-muted p-4">
              <Amount label="Efectivo contado" value={money(countedAmount)} />
              <Amount
                label="Diferencia"
                value={<span className={differenceClass}>{money(difference)}</span>}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCloseConfirmOpen(false)}
                disabled={isSaving}
              >
                Volver
              </Button>
              <Button
                type="button"
                onClick={() => void confirmClose()}
                disabled={isSaving}
                className="gap-2 bg-primary hover:bg-primary hover:brightness-90"
              >
                <LockKeyhole className="size-4" aria-hidden="true" />
                {isSaving ? "Cerrando…" : "Confirmar cierre"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block min-w-0 flex-1 space-y-1.5 text-sm font-medium">
    <span className="block">{label}</span>
    {children}
  </label>
);

const AmountField = ({ label, ...props }: InputProps & { label: string }) => (
  <Field label={label}>
    <div className="relative">
      <span
        className="pointer-events-none absolute left-3 top-2 font-mono text-sm text-muted"
        aria-hidden="true"
      >
        S/
      </span>
      <Input
        {...props}
        type="number"
        inputMode="decimal"
        step="0.01"
        placeholder="0.00"
        className={`${fieldClass} pl-9 font-mono tabular-nums`}
      />
    </div>
  </Field>
);

const Amount = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="min-w-0">
    <p className="text-xs text-muted">{label}</p>
    <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
  </div>
);

const TurnFooter = ({ date, name }: { date?: string | null; name: string }) => (
  <div className="flex flex-wrap justify-between gap-2 border-t border-line bg-surface-muted px-4 py-2 text-xs">
    <span className="text-muted">{date ? dateTime(date) : "—"}</span>
    <span>{name}</span>
  </div>
);
