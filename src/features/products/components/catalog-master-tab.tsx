import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Edit3, Layers3, Plus, Power, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { RowActions } from "@/components/ui/row-actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { httpClient } from "@/lib/api/http-client";

type MasterType = "categories" | "measurement-units";
type RecordItem = {
  id: string;
  name: string;
  code?: string | null;
  abbreviation?: string | null;
  isActive: boolean;
  createdAt: string;
};

const copy = {
  categories: {
    title: "Categorías",
    singular: "categoría",
    codeLabel: "Código de categoría",
    description: "Organiza el catálogo y mantén la clasificación disponible para nuevos productos.",
    icon: Layers3,
  },
  "measurement-units": {
    title: "Unidades de medida",
    singular: "unidad de medida",
    codeLabel: "Código interno",
    description: "Administra las unidades disponibles para registrar y operar los productos.",
    icon: Ruler,
  },
} as const;

export const CatalogMasterTab = ({ type }: { type: MasterType }) => {
  const queryClient = useQueryClient();
  const base = `/products/${type}`;
  const queryKey = ["catalog-master", type];
  const meta = copy[type];
  const Icon = meta.icon;
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecordItem | null>(null);
  const [name, setName] = useState("");
  const [abbreviation, setAbbreviation] = useState("");

  const query = useQuery({
    queryKey,
    queryFn: () => httpClient<RecordItem[]>(base),
  });

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingItem(null);
    setName("");
    setAbbreviation("");
  };

  const save = useMutation({
    mutationFn: (input: {
      id?: string;
      name: string;
      abbreviation?: string;
      isActive?: boolean;
    }) => {
      if (input.id) {
        return httpClient(`${base}/${input.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: input.name,
            ...(type === "measurement-units" ? { code: input.abbreviation } : {}),
            ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
          }),
        });
      }
      return httpClient(base, {
        method: "POST",
        body: JSON.stringify(
          type === "categories"
            ? { name: input.name }
            : { name: input.name, code: input.abbreviation },
        ),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      closeForm();
    },
  });

  const openCreate = () => {
    setEditingItem(null);
    setName("");
    setAbbreviation("");
    setIsFormOpen(true);
  };

  const openEdit = (item: RecordItem) => {
    setEditingItem(item);
    setName(item.name);
    setAbbreviation(item.abbreviation ?? "");
    setIsFormOpen(true);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedAbbreviation = abbreviation.trim();
    if (!trimmedName || (type === "measurement-units" && !trimmedAbbreviation)) return;
    save.mutate({
      id: editingItem?.id,
      name: trimmedName,
      abbreviation: type === "measurement-units" ? trimmedAbbreviation : undefined,
    });
  };

  const toggleStatus = (item: RecordItem) => {
    save.mutate({
      id: item.id,
      name: item.name,
      abbreviation: item.abbreviation ?? undefined,
      isActive: !item.isActive,
    });
  };

  return (
    <>
      <div className="mt-4">
        <Panel>
          <PanelHeader className="justify-between border-b-0">
            <div>
              <h2 className="font-heading text-base font-semibold">{meta.title}</h2>
              <p className="mt-1 text-sm text-muted">{meta.description}</p>
            </div>
            <Button
              onClick={openCreate}
              className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
            >
              <Plus className="size-4" aria-hidden="true" />
              Nueva {meta.singular}
            </Button>
          </PanelHeader>
          {query.isError && (
            <p role="alert" className="border-t border-line px-4 py-3 text-sm text-danger">
              No se pudieron cargar los registros.
            </p>
          )}
          <DataTable
            label={meta.title}
            rows={query.data ?? []}
            rowKey={(item) => item.id}
            className="min-w-[600px]"
            emptyMessage={query.isLoading ? "Cargando registros…" : "Aún no hay registros."}
            columns={[
              {
                label: meta.codeLabel,
                className: "font-numeric text-xs",
                render: (item) => item.code ?? "—",
              },
              { label: "Nombre", className: "font-semibold", render: (item) => item.name },
              ...(type === "measurement-units"
                ? [{ label: "Abreviatura", render: (item: RecordItem) => item.abbreviation ?? "—" }]
                : []),
              {
                label: "Estado",
                render: (item) => (
                  <Badge variant={item.isActive ? "success" : "secondary"}>
                    {item.isActive ? "Activo" : "Inactivo"}
                  </Badge>
                ),
              },
              {
                label: "Fecha de creación",
                render: (item) => new Date(item.createdAt).toLocaleDateString("es-PE"),
              },
              {
                label: "Acciones",
                align: "right",
                className: "py-2",
                render: (item) => (
                  <RowActions
                    label={`Acciones de ${item.name}`}
                    actions={[
                      {
                        label: "Editar",
                        inline: true,
                        icon: Edit3,
                        onSelect: () => openEdit(item),
                      },
                      {
                        label: item.isActive ? "Desactivar" : "Activar",
                        icon: Power,
                        onSelect: () => toggleStatus(item),
                      },
                    ]}
                  />
                ),
              },
            ]}
          />
        </Panel>
      </div>

      <Dialog
        isOpen={isFormOpen}
        onClose={closeForm}
        title={editingItem ? `Editar ${meta.singular}` : `Nueva ${meta.singular}`}
        description={
          editingItem
            ? "Actualiza la información manteniendo la trazabilidad del catálogo."
            : "Registra la información. El código interno se asignará automáticamente."
        }
        maxWidth="md"
        headerClassName="bg-gradient-to-r from-blue-700 to-indigo-700"
        titleClassName="text-white"
        descriptionClassName="text-blue-100"
        headerIcon={
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10 text-white">
            <Icon className="h-5 w-5" />
          </span>
        }
      >
        <form onSubmit={submit} className="space-y-5">
          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
              <p className="text-sm leading-6 text-slate-600">
                {editingItem
                  ? "Los productos ya relacionados conservarán su vínculo al actualizar este dato maestro."
                  : `El sistema generará automáticamente el ${meta.codeLabel.toLowerCase()} al guardar.`}
              </p>
            </div>
          </div>
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-slate-700">
              Nombre <span className="text-red-500">*</span>
            </span>
            <Input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={type === "categories" ? "Ej. Bebidas" : "Ej. Unidad"}
              disabled={save.isPending}
            />
          </label>
          {type === "measurement-units" && (
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-slate-700">
                Abreviatura <span className="text-red-500">*</span>
              </span>
              <Input
                value={abbreviation}
                onChange={(event) => setAbbreviation(event.target.value.toUpperCase())}
                placeholder="Ej. UND, KG, CAJ"
                maxLength={12}
                disabled={save.isPending}
              />
            </label>
          )}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <Button type="button" variant="ghost" onClick={closeForm} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                save.isPending ||
                !name.trim() ||
                (type === "measurement-units" && !abbreviation.trim())
              }
            >
              {save.isPending
                ? "Guardando..."
                : editingItem
                  ? "Guardar cambios"
                  : `Crear ${meta.singular}`}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
};
