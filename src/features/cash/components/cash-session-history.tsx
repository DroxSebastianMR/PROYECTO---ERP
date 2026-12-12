import { useState } from "react";
import { Download, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { CashSessionAudit } from "@/features/cash/components/cash-session-audit";
import type { CashSession } from "@/features/cash/types/cash.types";
import { dateTime, money } from "@/features/cash/utils/cash-session-display";

const amountClass = "whitespace-nowrap tabular-nums";

export const CashTurnStatus = ({ turn }: { turn: CashSession }) => {
  const difference = Number(turn.difference);
  const [label, variant] =
    turn.status === "OPEN"
      ? (["Abierta", "success"] as const)
      : turn.difference == null
        ? (["Cerrada", "secondary"] as const)
        : difference < 0
          ? (["Con faltante", "destructive"] as const)
          : difference > 0
            ? (["Sobrante", "warning"] as const)
            : (["Cuadrado", "success"] as const);
  return (
    <Badge variant={variant} className="gap-1.5 whitespace-nowrap">
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </Badge>
  );
};

export const CashSessionHistory = ({ history }: { history: CashSession[] }) => {
  const [selectedSession, setSelectedSession] = useState<string | null>(null);

  return (
    <Panel>
      <PanelHeader className="justify-between border-b-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">Historial de turnos</h2>
          <Badge variant="outline" className="border-line bg-surface text-muted">
            {history.length} {history.length === 1 ? "registro" : "registros"}
          </Badge>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => window.print()}
          className="h-8 gap-2 border-line"
        >
          <Download className="size-4 text-primary" aria-hidden="true" />
          Exportar PDF
        </Button>
      </PanelHeader>
      <DataTable
        label="Historial de turnos"
        rows={history}
        rowKey={(turn) => turn.id}
        className="min-w-[700px]"
        emptyMessage="Aún no hay turnos registrados."
        columns={[
          {
            label: "Fecha",
            className: "whitespace-nowrap text-muted",
            render: (turn) => dateTime(turn.closedAt ?? turn.openedAt),
          },
          {
            label: "Responsable",
            className: "font-medium",
            render: (turn) => turn.closedBy?.fullName ?? turn.openedBy.fullName,
          },
          {
            label: "Apertura",
            align: "right",
            className: amountClass,
            render: (turn) => money(turn.openingAmount),
          },
          {
            label: "Cierre",
            align: "right",
            className: amountClass,
            render: (turn) => (turn.closingAmount == null ? "—" : money(turn.closingAmount)),
          },
          {
            label: "Diferencia",
            align: "right",
            className: amountClass,
            render: (turn) => (turn.difference == null ? "—" : money(turn.difference)),
          },
          { label: "Estado", render: (turn) => <CashTurnStatus turn={turn} /> },
          {
            label: "Acciones",
            align: "right",
            render: (turn) => (
              <Button
                type="button"
                variant="ghost"
                aria-label={`Ver detalle del turno de ${dateTime(turn.openedAt)}`}
                onClick={() => setSelectedSession(turn.id)}
                className="size-8 p-0 text-muted hover:bg-surface-muted hover:text-primary"
              >
                <Eye className="size-4" aria-hidden="true" />
              </Button>
            ),
          },
        ]}
      />
      {selectedSession && (
        <CashSessionAudit sessionId={selectedSession} onClose={() => setSelectedSession(null)} />
      )}
    </Panel>
  );
};
