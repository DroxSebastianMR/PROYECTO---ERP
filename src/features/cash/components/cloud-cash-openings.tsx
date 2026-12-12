import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlignLeft,
  ArrowLeft,
  Banknote,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  Ellipsis,
  History,
  ReceiptText,
} from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { MetricCard, Panel, PanelHeader } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { httpClient } from "@/lib/api/http-client";

interface CloudCashOpening {
  cashSessionId: string;
  cashRegisterId: string;
  receivedAt: string;
  cashRegisterName: string;
  openedByName: string;
  openedAt: string;
  openingAmount: string;
  openingNotes: string | null;
  closedAt: string | null;
}

const timeZone = "America/Lima";
const dateTime = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone,
});
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeZone });
const time = new Intl.DateTimeFormat("es-PE", { timeStyle: "short", timeZone });
const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const CashStatus = ({ closed }: { closed: boolean }) => (
  <Badge variant={closed ? "secondary" : "success"} className="gap-1.5 whitespace-nowrap">
    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
    {closed ? "Cerrada" : "Abierta"}
  </Badge>
);

export const CloudCashOpenings = () => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [day, setDay] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const openings = useQuery({
    queryKey: ["cash", "cloud-openings"],
    queryFn: () => httpClient<CloudCashOpening[]>("/cash/openings"),
    refetchInterval: 60_000,
  });

  const rows = openings.data ?? [];
  const selected = rows.find((row) => row.cashSessionId === selectedId);
  if (openings.isPending)
    return (
      <p role="status" className="py-8 text-sm text-slate-500">
        Cargando aperturas…
      </p>
    );
  if (!openings.data)
    return (
      <div
        role="alert"
        className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white p-4 text-sm"
      >
        <span>No se pudieron cargar las aperturas recibidas.</span>
        <Button variant="outline" onClick={() => void openings.refetch()}>
          Reintentar
        </Button>
      </div>
    );

  const latest = rows[0];
  const openRows = rows.filter((row) => !row.closedAt);
  const total =
    openRows.reduce((sum, row) => sum + Math.round(Number(row.openingAmount) * 100), 0) / 100;
  const today = date.format(new Date());
  const term = search.trim().toLocaleLowerCase("es");
  const visibleRows = rows.filter(
    (row) =>
      (row.cashRegisterName.toLocaleLowerCase("es").includes(term) ||
        row.openedByName.toLocaleLowerCase("es").includes(term)) &&
      (status === "all" || (status === "closed" ? Boolean(row.closedAt) : !row.closedAt)) &&
      (day === "all" || date.format(new Date(row.openedAt)) === today),
  );

  return (
    <div className="mt-4 space-y-4">
      {openings.isRefetchError && (
        <p role="status" className="text-sm text-red-700">
          Falló la actualización. Se muestran las últimas aperturas consultadas.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard
          title="Cajas abiertas"
          badge={
            <Badge variant="success">
              {openRows.length} de {rows.length}
            </Badge>
          }
          icon={<ReceiptText className="size-5" />}
          value={openRows.length}
          detail={
            openRows.length
              ? openRows.map((row) => row.cashRegisterName).join(", ")
              : "Sin aperturas activas en los registros cargados"
          }
        />
        <MetricCard
          title="Fondo inicial activo"
          badge={<Badge className="border-line bg-primary-soft text-primary">Soles</Badge>}
          icon={<Banknote className="size-5" />}
          value={<span className="font-numeric tabular-nums">{currency.format(total)}</span>}
          detail="Fondo de las cajas abiertas en los registros cargados"
        />
        <MetricCard
          title="Última apertura"
          badge={
            latest && <Badge variant="secondary">{date.format(new Date(latest.openedAt))}</Badge>
          }
          icon={<Clock3 className="size-5" />}
          value={
            <span className="font-numeric tabular-nums">
              {latest ? time.format(new Date(latest.openedAt)) : "—"}
            </span>
          }
          detail={
            latest
              ? [latest.cashRegisterName, latest.openedByName].join(" · ")
              : "Sin aperturas registradas"
          }
        />
      </div>
      <Panel>
        <PanelHeader className="border-b-0">
          <div className="relative w-full sm:w-64">
            <SearchInput
              aria-label="Buscar por caja u operador"
              placeholder="Buscar por caja u operador..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="relative">
            <Select
              aria-label="Estado"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-9 border-line pr-8"
            >
              <option value="all">Estado: Todos</option>
              <option value="open">Abiertas</option>
              <option value="closed">Cerradas</option>
            </Select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-slate-500"
              aria-hidden="true"
            />
          </div>
          <div className="relative">
            <Select
              aria-label="Fecha de apertura"
              value={day}
              onChange={(event) => setDay(event.target.value)}
              className="h-9 border-line pr-8"
            >
              <option value="all">Fecha: Todas</option>
              <option value="today">Hoy</option>
            </Select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-slate-500"
              aria-hidden="true"
            />
          </div>
          <p className="text-sm text-muted lg:ml-auto">
            Mostrando {visibleRows.length} de {rows.length} aperturas recientes
          </p>
        </PanelHeader>
        <DataTable
          key={JSON.stringify([search, status, day])}
          label="Aperturas sincronizadas"
          rows={visibleRows}
          rowKey={(row) => row.cashSessionId}
          className="min-w-[760px]"
          emptyMessage={
            rows.length
              ? "Ninguna apertura coincide con los filtros."
              : "Aún no se han recibido aperturas de caja."
          }
          columns={[
            {
              label: "Abierto a las",
              className: "whitespace-nowrap font-numeric text-xs",
              render: (row) => dateTime.format(new Date(row.openedAt)),
            },
            { label: "Caja", className: "font-semibold", render: (row) => row.cashRegisterName },
            { label: "Operador", render: (row) => row.openedByName },
            {
              label: "Monto inicial",
              align: "right",
              className: "whitespace-nowrap font-numeric font-medium",
              render: (row) => currency.format(Number(row.openingAmount)),
            },
            {
              label: "Observación",
              render: (row) => (
                <span className="block max-w-[20rem] truncate text-muted">
                  {row.openingNotes || "—"}
                </span>
              ),
            },
            { label: "Estado", render: (row) => <CashStatus closed={Boolean(row.closedAt)} /> },
            {
              label: "Acción",
              align: "right",
              className: "py-2",
              render: (row) => (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedId(row.cashSessionId)}
                  aria-label={[
                    "Ver detalle de",
                    row.cashRegisterName,
                    dateTime.format(new Date(row.openedAt)),
                  ].join(" ")}
                  className="size-9 p-0"
                >
                  <Ellipsis className="size-4" />
                </Button>
              ),
            },
          ]}
        />
      </Panel>
      {selected && (
        <CashOpeningDetail
          key={selected.cashSessionId}
          opening={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
};

const CashOpeningDetail = ({
  opening,
  onClose,
}: {
  opening: CloudCashOpening;
  onClose: () => void;
}) => {
  const [showHistory, setShowHistory] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");
  const reference = opening.cashSessionId.slice(0, 8).toUpperCase();
  const openedAt = dateTime.format(new Date(opening.openedAt));
  const amount = currency.format(Number(opening.openingAmount));
  const history = useQuery({
    queryKey: ["cash", "cloud-openings", opening.cashRegisterId],
    queryFn: () =>
      httpClient<CloudCashOpening[]>(
        `/cash/openings?cashRegisterId=${encodeURIComponent(opening.cashRegisterId)}`,
      ),
    enabled: showHistory,
  });
  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(
        [
          `Apertura ${reference} · ${opening.cashRegisterName}`,
          `Estado: ${opening.closedAt ? "Cerrada" : "Abierta"}`,
          `Operador: ${opening.openedByName}`,
          `Abierto a las: ${openedAt}`,
          `Monto inicial: ${amount}`,
          `Observación: ${opening.openingNotes || "Sin observación registrada"}`,
        ].join("\n"),
      );
      setCopyMessage("Resumen copiado.");
    } catch {
      setCopyMessage("El navegador no pudo copiar el resumen.");
    }
  };

  return (
    <DetailSheet
      open
      onClose={onClose}
      title={showHistory ? "Historial de aperturas" : "Detalle de apertura"}
      titleAside={
        !showHistory && (
          <span
            className="rounded-lg border border-line bg-surface-muted px-2 py-1 font-numeric text-xs text-muted"
            title={opening.cashSessionId}
          >
            {reference}
          </span>
        )
      }
    >
      {showHistory ? (
        <div className="space-y-3">
          <Button
            variant="ghost"
            onClick={() => setShowHistory(false)}
            className="gap-2 text-primary"
          >
            <ArrowLeft className="size-4" />
            Volver al detalle
          </Button>
          <Panel>
            <PanelHeader>{opening.cashRegisterName}</PanelHeader>
            {history.isPending && (
              <p role="status" className="p-4 text-sm text-muted">
                Cargando aperturas…
              </p>
            )}
            {history.isError && (
              <div role="alert" className="p-4 text-sm text-muted">
                <p>No se pudo cargar el historial.</p>
                <Button variant="outline" onClick={() => void history.refetch()} className="mt-2">
                  Reintentar
                </Button>
              </div>
            )}
            {history.data && (
              <DataTable
                label="Últimas aperturas de esta caja"
                rows={history.data}
                rowKey={(row) => row.cashSessionId}
                emptyMessage="Sin aperturas sincronizadas."
                columns={[
                  {
                    label: "Abierto a las",
                    render: (row) => dateTime.format(new Date(row.openedAt)),
                  },
                  {
                    label: "Estado",
                    render: (row) => <CashStatus closed={Boolean(row.closedAt)} />,
                  },
                  {
                    label: "Monto inicial",
                    align: "right",
                    className: "whitespace-nowrap font-numeric",
                    render: (row) => currency.format(Number(row.openingAmount)),
                  },
                ]}
              />
            )}
          </Panel>
        </div>
      ) : (
        <div className="space-y-3">
          <Panel className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Caja</p>
                <h3 className="mt-1 break-words font-heading text-lg font-semibold">
                  {opening.cashRegisterName}
                </h3>
              </div>
              <CashStatus closed={Boolean(opening.closedAt)} />
            </div>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-line pt-3">
              <span className="text-sm font-medium text-muted">Monto inicial declarado</span>
              <strong className="text-2xl font-semibold tabular-nums">{amount}</strong>
            </div>
          </Panel>
          <Panel>
            <dl className="divide-y divide-line text-sm">
              {[
                ["Operador responsable", opening.openedByName],
                ["Abierto a las (hora local)", openedAt],
                ["Origen de registro", "Ventas Locales"],
                [
                  "Apertura recibida en Cloud",
                  opening.receivedAt ? dateTime.format(new Date(opening.receivedAt)) : "—",
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-wrap justify-between gap-x-3 gap-y-1 px-4 py-3"
                >
                  <dt className="text-xs font-medium text-muted">{label}</dt>
                  <dd className="min-w-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel className="p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <AlignLeft className="size-4" aria-hidden="true" />
              Observación registrada
            </h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
              {opening.openingNotes || "Sin observación registrada."}
            </p>
          </Panel>
          <Panel className="p-3">
            <Button
              variant="ghost"
              onClick={() => void copySummary()}
              className="h-auto min-h-10 w-full justify-start gap-3 whitespace-normal px-3 text-left"
            >
              <Copy className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="flex-1">Copiar resumen de apertura</span>
              <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              onClick={() => setShowHistory(true)}
              className="h-auto min-h-10 w-full justify-start gap-3 whitespace-normal px-3 text-left"
            >
              <History className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="flex-1">Ver historial de {opening.cashRegisterName}</span>
              <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
            </Button>
            {copyMessage && (
              <p role="status" className="px-3 pt-1 text-xs text-muted">
                {copyMessage}
              </p>
            )}
          </Panel>
        </div>
      )}
    </DetailSheet>
  );
};
