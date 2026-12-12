import { Children, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Banknote, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cashService } from "@/features/cash/services/cash.service";
import { dateTime, money } from "@/features/cash/utils/cash-session-display";

export const CashSessionAudit = ({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) => {
  const {
    data: activity,
    isPending,
    isError,
  } = useQuery({
    queryKey: ["cash", "session-audit", sessionId],
    queryFn: () => cashService.getSessionActivity(sessionId),
  });

  return (
    <Dialog
      isOpen
      onClose={onClose}
      title="Auditoría del turno"
      description="Trazabilidad de movimientos y observaciones del turno."
      maxWidth="2xl"
    >
      <div className="space-y-6">
        {isError && (
          <p role="alert" className="py-8 text-center text-sm text-danger">
            No se pudo cargar la auditoría.
          </p>
        )}
        {isPending && (
          <p className="py-10 text-center text-sm text-muted">Cargando detalle del turno...</p>
        )}
        {activity && (
          <>
            <section className="rounded-xl border border-line bg-surface-muted p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-600 text-white">
                  <Wallet className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-ink">{activity.session.cashRegister.name}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    Responsable: {activity.session.openedBy.fullName} · Apertura:{" "}
                    {dateTime(activity.session.openedAt)}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <AuditMetric label="Apertura" value={money(activity.session.openingAmount)} />
                <AuditMetric
                  label="Cierre"
                  value={
                    activity.session.closingAmount == null
                      ? "Pendiente"
                      : money(activity.session.closingAmount)
                  }
                />
                <AuditMetric
                  label="Diferencia"
                  value={
                    activity.session.difference == null
                      ? "Pendiente"
                      : money(activity.session.difference)
                  }
                />
              </div>
              {activity.session.closingNotes && (
                <p className="mt-4 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-muted">
                  <strong className="text-ink">Observación de cierre:</strong>{" "}
                  {activity.session.closingNotes}
                </p>
              )}
            </section>
            <AuditSection
              title="Movimientos registrados"
              icon={<Banknote className="h-4 w-4" />}
              empty="No hubo movimientos durante este turno."
            >
              {activity.movements.map((movement) => (
                <div
                  key={movement.id}
                  className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface-muted px-3.5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{movement.description}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {movement.user} · {dateTime(movement.createdAt)} · {movement.paymentMethod}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge variant={movement.type === "INCOME" ? "success" : "destructive"}>
                      {movement.type === "INCOME" ? "Ingreso" : "Egreso"}
                    </Badge>
                    <p
                      className={`mt-1 font-semibold ${movement.type === "INCOME" ? "text-emerald-700" : "text-rose-700"}`}
                    >
                      {movement.type === "INCOME" ? "+" : "-"}
                      {money(movement.amount)}
                    </p>
                  </div>
                </div>
              ))}
            </AuditSection>
          </>
        )}
        <div className="flex justify-end border-t border-line pt-5">
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </Dialog>
  );
};
const AuditSection = ({
  title,
  icon,
  empty,
  children,
}: {
  title: string;
  icon: ReactNode;
  empty: string;
  children: ReactNode;
}) => (
  <section>
    <div className="flex items-center gap-2">
      <span className="grid h-7 w-7 place-items-center rounded-md bg-primary-soft text-primary">
        {icon}
      </span>
      <h3 className="font-semibold text-ink">{title}</h3>
    </div>
    <div className="mt-3 space-y-2">
      {Children.count(children) ? (
        children
      ) : (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-muted">
          {empty}
        </div>
      )}
    </div>
  </section>
);
const AuditMetric = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
    <p className="mt-1 font-bold text-ink">{value}</p>
  </div>
);
