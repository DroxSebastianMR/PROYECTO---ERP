import { Select } from "@/components/ui/select";
import { TablePagination } from "@/components/ui/table-pagination";
import { TABLE_PAGE_SIZE } from "@/lib/table-pagination";
import { ModuleHeader } from "@/components/ui/module-header";
import { DataTable } from "@/components/ui/data-table";
import { RowActions } from "@/components/ui/row-actions";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Power, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { purchaseService } from "@/features/purchases/services/purchase.service";
import type { Supplier, SupplierInput } from "@/features/purchases/types/purchase.types";

const SUPPLIER_CATALOG_KEY = ["purchases", "supplier-catalog"] as const;
const emptyForm: SupplierInput = { businessName: "", paymentTermsDays: 30 };

export const SupplierMasterTab = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierInput>(emptyForm);
  const query = useQuery({
    queryKey: SUPPLIER_CATALOG_KEY,
    queryFn: purchaseService.getSupplierCatalog,
  });
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: SUPPLIER_CATALOG_KEY }),
      queryClient.invalidateQueries({ queryKey: ["purchases", "suppliers"] }),
    ]);
  };
  const save = useMutation({
    mutationFn: (input: SupplierInput) =>
      editing
        ? purchaseService.updateSupplier(editing.id, input)
        : purchaseService.createSupplier(input),
    onSuccess: async () => {
      await invalidate();
      closeForm();
    },
  });
  const changeStatus = useMutation({
    mutationFn: (supplier: Supplier) =>
      purchaseService.updateSupplier(supplier.id, { isActive: !supplier.isActive }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (supplier: Supplier) => purchaseService.deleteSupplier(supplier.id),
    onSuccess: async () => {
      await invalidate();
      setDeleting(null);
    },
  });
  const suppliers = useMemo(
    () =>
      (query.data ?? []).filter((supplier) => {
        if (status !== "ALL" && supplier.isActive !== (status === "ACTIVE")) return false;
        const value = search.trim().toLowerCase();
        return (
          !value ||
          [
            supplier.code,
            supplier.businessName,
            supplier.tradeName,
            supplier.ruc,
            supplier.contactName,
          ]
            .filter(Boolean)
            .some((field) => field!.toLowerCase().includes(value))
        );
      }),
    [query.data, search, status],
  );
  const pageCount = Math.max(1, Math.ceil(suppliers.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = suppliers.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE);
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setForm(emptyForm);
  };
  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };
  const openEdit = (supplier: Supplier) => {
    setEditing(supplier);
    setForm({
      ruc: supplier.ruc ?? "",
      businessName: supplier.businessName,
      tradeName: supplier.tradeName ?? "",
      address: supplier.address ?? "",
      phone: supplier.phone ?? "",
      email: supplier.email ?? "",
      contactName: supplier.contactName ?? "",
      paymentTermsDays: supplier.paymentTermsDays,
      isActive: supplier.isActive,
    });
    setFormOpen(true);
  };
  const update = (key: keyof SupplierInput, value: string | number) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.businessName.trim()) return;
    const optional = (value?: string) => value?.trim() || undefined;
    const input: SupplierInput = {
      businessName: form.businessName.trim(),
      ruc: optional(form.ruc),
      tradeName: optional(form.tradeName),
      address: optional(form.address),
      phone: optional(form.phone),
      email: optional(form.email),
      contactName: optional(form.contactName),
      paymentTermsDays: form.paymentTermsDays,
      isActive: form.isActive,
    };
    save.mutate(input);
  };
  const activeCount = (query.data ?? []).filter((supplier) => supplier.isActive).length;

  return (
    <>
      <ModuleHeader
        title="Proveedores"
        description="Administra los proveedores disponibles para registrar compras."
      >
        <Button onClick={openCreate} className="h-9 gap-2 bg-primary hover:bg-primary-deep">
          <Plus className="size-4" aria-hidden="true" /> Nuevo proveedor
        </Button>
      </ModuleHeader>
      <Panel>
        <PanelHeader className="justify-between border-b-0">
          <div className="w-full sm:w-80">
            <SearchInput
              aria-label="Buscar proveedores"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Buscar por código, RUC o proveedor…"
            />
          </div>
          <Select
            aria-label="Estado del proveedor"
            value={status}
            className="h-9 border-line bg-surface sm:w-48"
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">Todos los estados</option>
            <option value="ACTIVE">Activos</option>
            <option value="INACTIVE">Inactivos</option>
          </Select>
          <p className="text-sm text-muted sm:ml-auto">
            {activeCount} activos de {query.data?.length ?? 0}
          </p>
        </PanelHeader>
        <DataTable
          label="Proveedores"
          rows={rows}
          rowKey={(supplier) => supplier.id}
          emptyMessage={
            query.isLoading ? "Cargando proveedores…" : "No se encontraron proveedores."
          }
          className="min-w-[760px]"
          columns={[
            {
              label: "Código",
              render: (supplier) => (
                <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-600">
                  {supplier.code}
                </span>
              ),
            },
            {
              label: "Proveedor",
              render: (supplier) => (
                <>
                  <p className="font-semibold text-slate-800">{supplier.businessName}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {supplier.tradeName || "Sin nombre comercial"}
                  </p>
                </>
              ),
            },
            {
              label: "RUC",
              className: "font-mono text-muted",
              render: (supplier) => supplier.ruc || "—",
            },
            {
              label: "Contacto",
              render: (supplier) => (
                <>
                  <p className="text-slate-700">{supplier.contactName || "Sin contacto"}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {supplier.phone || supplier.email || "Sin datos"}
                  </p>
                </>
              ),
            },
            {
              label: "Condición",
              className: "text-muted",
              render: (supplier) => <>{supplier.paymentTermsDays} días</>,
            },
            {
              label: "Estado",
              render: (supplier) => (
                <span
                  className={
                    supplier.isActive
                      ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                      : "inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500"
                  }
                >
                  {supplier.isActive ? "Activo" : "Inactivo"}
                </span>
              ),
            },
            {
              label: "Acciones",
              align: "right",
              render: (supplier) => (
                <RowActions
                  label={`Acciones de ${supplier.businessName}`}
                  actions={[
                    {
                      label: "Editar proveedor",
                      inline: true,
                      icon: Edit3,
                      onSelect: () => openEdit(supplier),
                    },
                    {
                      label: supplier.isActive ? "Desactivar" : "Activar",
                      icon: Power,
                      onSelect: () => changeStatus.mutate(supplier),
                    },
                    {
                      label: "Eliminar proveedor",
                      icon: Trash2,
                      onSelect: () => setDeleting(supplier),
                      destructive: true,
                    },
                  ]}
                />
              ),
            },
          ]}
        />
        <TablePagination
          page={currentPage}
          pageCount={pageCount}

          setPage={setPage}
        />
      </Panel>
      <DetailSheet
        open={formOpen}
        onClose={closeForm}
        dismissible={!save.isPending}
        title={editing ? "Editar proveedor" : "Nuevo proveedor"}
      >
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Razón social" required>
              <Input
                autoFocus
                value={form.businessName}
                onChange={(e) => update("businessName", e.target.value)}
                placeholder="Ej. Distribuidora Andina S.A.C."
              />
            </Field>
            <Field label="RUC">
              <Input
                value={form.ruc ?? ""}
                onChange={(e) => update("ruc", e.target.value)}
                inputMode="numeric"
                maxLength={15}
                placeholder="20123456789"
              />
            </Field>
            <Field label="Nombre comercial">
              <Input
                value={form.tradeName ?? ""}
                onChange={(e) => update("tradeName", e.target.value)}
                placeholder="Nombre visible"
              />
            </Field>
            <Field label="Contacto">
              <Input
                value={form.contactName ?? ""}
                onChange={(e) => update("contactName", e.target.value)}
                placeholder="Persona responsable"
              />
            </Field>
            <Field label="Teléfono">
              <Input
                value={form.phone ?? ""}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="999 999 999"
              />
            </Field>
            <Field label="Correo">
              <Input
                type="email"
                value={form.email ?? ""}
                onChange={(e) => update("email", e.target.value)}
                placeholder="ventas@empresa.pe"
              />
            </Field>
            <Field label="Días de pago">
              <Input
                type="number"
                min="0"
                max="365"
                value={form.paymentTermsDays ?? 30}
                onChange={(e) => update("paymentTermsDays", Number(e.target.value))}
              />
            </Field>
            <Field label="Dirección">
              <Input
                value={form.address ?? ""}
                onChange={(e) => update("address", e.target.value)}
                placeholder="Dirección fiscal o comercial"
              />
            </Field>
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <Button type="button" variant="ghost" onClick={closeForm} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending || !form.businessName.trim()}>
              {save.isPending ? "Guardando..." : editing ? "Guardar cambios" : "Crear proveedor"}
            </Button>
          </div>
        </form>
      </DetailSheet>
      <Dialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Eliminar proveedor"
        description="La eliminación conserva la trazabilidad comercial."
        maxWidth="md"
      >
        <div className="space-y-5">
          <p className="text-sm leading-6 text-slate-600">
            {deleting?.purchasesCount ? (
              <>
                Este proveedor tiene <strong>{deleting.purchasesCount} compra(s)</strong>. Se
                desactivará y dejará de aparecer al registrar nuevas compras.
              </>
            ) : (
              <>El proveedor no tiene compras asociadas y se eliminará permanentemente.</>
            )}
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={remove.isPending}>
              Cancelar
            </Button>
            <Button
              className="bg-rose-600 text-white hover:bg-rose-700"
              onClick={() => deleting && remove.mutate(deleting)}
              disabled={remove.isPending}
            >
              {remove.isPending
                ? "Procesando..."
                : deleting?.purchasesCount
                  ? "Desactivar proveedor"
                  : "Eliminar proveedor"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
};

const Field = ({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) => (
  <label className="block space-y-2">
    <span className="text-sm font-semibold text-slate-700">
      {label}
      {required && <span className="text-rose-500"> *</span>}
    </span>
    {children}
  </label>
);
