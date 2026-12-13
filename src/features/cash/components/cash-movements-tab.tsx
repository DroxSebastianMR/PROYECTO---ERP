import { RecordCode } from "@/components/ui/record-code";
import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  Download,
  Plus,
  WalletCards,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard, Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import type { CashMovement, CurrentCash } from "@/features/cash/types/cash.types";

const money = (value: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(value);
const time = (value: string) =>
  new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short" }).format(
    new Date(value),
  );

export const CashMovementsTab = ({
  current,
  movements,
  isSaving,
  onCreate,
}: {
  current: CurrentCash;
  movements: CashMovement[];
  isSaving: boolean;
  onCreate: (input: {
    type: "INCOME" | "EXPENSE";
    description: string;
    amount: number;
    paymentMethod: "CASH" | "BANK_TRANSFER" | "CARD" | "YAPE_PLIN";
  }) => Promise<unknown>;
}) => {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "INCOME" | "EXPENSE">("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [type, setType] = useState<"INCOME" | "EXPENSE">("INCOME");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "BANK_TRANSFER" | "CARD" | "YAPE_PLIN"
  >("CASH");
  const visibleMovements = useMemo(
    () =>
      movements.filter(
        (movement) =>
          (filter === "ALL" || movement.type === filter) &&
          (!search ||
            movement.description.toLowerCase().includes(search.toLowerCase()) ||
            movement.user.toLowerCase().includes(search.toLowerCase())),
      ),
    [filter, movements, search],
  );
  const income = movements
    .filter((movement) => movement.type === "INCOME")
    .reduce((total, movement) => total + movement.amount, 0);
  const expense = movements
    .filter((movement) => movement.type === "EXPENSE")
    .reduce((total, movement) => total + movement.amount, 0);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await onCreate({
        type,
        description: description.trim(),
        amount: Number(amount),
        paymentMethod,
      });
      setDescription("");
      setAmount("");
      setPaymentMethod("CASH");
      setIsModalOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo registrar el movimiento.");
    }
  };
  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Saldo actual"
          value={
            <span className="font-numeric">{money(current?.summary.expectedAmount ?? 0)}</span>
          }
          icon={<WalletCards className="size-5" />}
          detail="Disponible en caja"
        />
        <MetricCard
          title="Caja inicial"
          value={<span className="font-numeric">{money(current?.summary.openingAmount ?? 0)}</span>}
          icon={<WalletCards className="size-5" />}
          detail={current ? `Abierta el ${time(current.session.openedAt)}` : "Sin caja abierta"}
        />
        <MetricCard
          title="Ingresos del día"
          value={<span className="font-numeric">{money(income)}</span>}
          icon={<ArrowUpRight className="size-5" />}
          detail="Ventas y otros ingresos"
        />
        <MetricCard
          title="Egresos del día"
          value={<span className="font-numeric">{money(expense)}</span>}
          icon={<ArrowDownRight className="size-5" />}
          detail="Pagos y salidas de dinero"
        />
      </div>
      <Panel>
        <PanelHeader className="border-b-0">
          <div className="w-full sm:w-64">
            <SearchInput
              aria-label="Buscar movimientos por descripción o usuario"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por descripción o usuario..."
            />
          </div>
          <div className="relative">
            <Select
              aria-label="Tipo de movimiento"
              value={filter}
              onChange={(event) => setFilter(event.target.value as typeof filter)}
              className="h-9 border-line pr-8"
            >
              <option value="ALL">Todos los tipos</option>
              <option value="INCOME">Ingresos</option>
              <option value="EXPENSE">Egresos</option>
            </Select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-muted"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              className="h-9 gap-2 border-line text-muted"
            >
              <Download className="size-4" aria-hidden="true" />
              Exportar
            </Button>
            <Button
              type="button"
              disabled={!current}
              onClick={() => setIsModalOpen(true)}
              className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
            >
              <Plus className="size-4" aria-hidden="true" />
              Nuevo movimiento
            </Button>
          </div>
        </PanelHeader>
        <DataTable
          label="Movimientos de caja"
          rows={visibleMovements.map((movement, index) => ({
            ...movement,
            number: "MOV-" + String(index + 1).padStart(6, "0"),
          }))}
          rowKey={(movement) => movement.id}
          className="min-w-[790px]"
          emptyMessage={
            current
              ? "No hay movimientos para los filtros seleccionados."
              : "No existe una caja abierta."
          }
          columns={[
            {
              label: "N.º movimiento",
              render: (movement) => <RecordCode>{movement.number}</RecordCode>,
            },
            {
              label: "Fecha y hora",
              className: "whitespace-nowrap font-numeric text-xs",
              render: (movement) => time(movement.createdAt),
            },
            {
              label: "Tipo",
              render: (movement) => (
                <Badge variant={movement.type === "INCOME" ? "success" : "destructive"}>
                  {movement.type === "INCOME" ? "Ingreso" : "Egreso"}
                </Badge>
              ),
            },
            {
              label: "Descripción",
              className: "font-medium",
              render: (movement) => movement.description,
            },
            { label: "Método de pago", render: (movement) => paymentLabel(movement.paymentMethod) },
            { label: "Usuario", render: (movement) => movement.user },
            {
              label: "Monto",
              align: "right",
              className: "whitespace-nowrap font-numeric font-medium",
              render: (movement) => (
                <span className={movement.type === "INCOME" ? "text-emerald-700" : "text-danger"}>
                  {movement.type === "INCOME" ? "+ " : "- "}
                  {money(movement.amount)}
                </span>
              ),
            },
          ]}
        />
      </Panel>
      <Dialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nuevo movimiento"
        description="Registra un ingreso o egreso asociado a la caja abierta."
        maxWidth="md"
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-muted">
              Tipo
              <Select
                className="mt-1.5"
                value={type}
                onChange={(event) => setType(event.target.value as typeof type)}
              >
                <option value="INCOME">Ingreso</option>
                <option value="EXPENSE">Egreso</option>
              </Select>
            </label>
            <label className="text-sm font-medium text-muted">
              Método de pago
              <Select
                className="mt-1.5"
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)}
              >
                <option value="CASH">Efectivo</option>
                <option value="BANK_TRANSFER">Transferencia</option>
                <option value="CARD">Tarjeta</option>
                <option value="YAPE_PLIN">Yape / Plin</option>
              </Select>
            </label>
          </div>
          <label className="block text-sm font-medium text-muted">
            Descripción
            <Input
              className="mt-1.5"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              minLength={3}
              required
              placeholder="Ej. Pago de movilidad"
            />
          </label>
          <label className="block text-sm font-medium text-muted">
            Monto
            <Input
              className="mt-1.5"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
              placeholder="S/ 0.00"
            />
          </label>
          <div className="flex justify-end gap-3 border-t border-line pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? "Guardando..." : "Guardar movimiento"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};

const paymentLabel = (value: string) =>
  ({ CASH: "Efectivo", BANK_TRANSFER: "Transferencia", CARD: "Tarjeta", YAPE_PLIN: "Yape / Plin" })[
    value
  ] ?? value;
