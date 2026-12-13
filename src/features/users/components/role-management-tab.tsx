import { useId, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { RowActionButton } from "@/components/ui/row-actions";
import { SearchInput } from "@/components/ui/search-input";
import { TablePagination } from "@/components/ui/table-pagination";
import { TABLE_PAGE_SIZE } from "@/lib/table-pagination";
import { PERMISSION_LABELS, type Permission } from "@/lib/permissions";
import {
  ROLE_LABELS,
  type AccessRoleDefinition,
  type UserRoleDefinition,
} from "@/features/users/types/user.types";

type RoleRow = {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
  custom: boolean;
  active: boolean;
};
type Props = {
  roles: UserRoleDefinition[];
  permissions: string[];
  accessRoles: AccessRoleDefinition[];
  isSaving: boolean;
  canManage: boolean;
  onCreateRole: (input: {
    name: string;
    description?: string;
    permissions: string[];
  }) => Promise<unknown>;
};

const labelFor = (code: string) => PERMISSION_LABELS[code as Permission] ?? code;

export const RoleManagementTab = ({
  roles,
  permissions,
  accessRoles,
  isSaving,
  canManage,
  onCreateRole,
}: Props) => {
  const formId = useId();
  const [search, setSearch] = useState("");
  const [permissionSearch, setPermissionSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const [selected, setSelected] = useState<RoleRow | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [error, setError] = useState("");
  const rows: RoleRow[] = [
    ...roles.map((item) => ({
      id: item.role,
      name: ROLE_LABELS[item.role],
      description: item.description?.join(" · "),
      permissions: item.permissions,
      custom: false,
      active: true,
    })),
    ...accessRoles.map((item) => ({
      ...item,
      description: item.description ?? undefined,
      custom: true,
      active: item.isActive,
    })),
  ];
  const filtered = rows.filter((row) =>
    row.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const available = isCreating ? permissions : (selected?.permissions ?? []);
  const groups = new Map<string, string[]>();
  for (const permission of available) {
    if (
      !(labelFor(permission) + " " + permission)
        .toLowerCase()
        .includes(permissionSearch.trim().toLowerCase())
    )
      continue;
    const module = permission.split(".")[0];
    groups.set(module, [...(groups.get(module) ?? []), permission]);
  }
  const moduleLabels: Record<string, string> = {
    dashboard: "Dashboard",
    sales: "Ventas",
    cash: "Caja",
    products: "Productos",
    purchases: "Compras",
    inventory: "Inventario",
    users: "Usuarios",
    customers: "Clientes",
    reports: "Reportes",
    settings: "Configuración",
  };
  const close = () => {
    if (!isSaving) {
      setIsCreating(false);
      setSelected(null);
    }
  };
  const openCreate = () => {
    setName("");
    setDescription("");
    setChecked([]);
    setPermissionSearch("");
    setError("");
    setIsCreating(true);
  };

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader className="justify-between">
          <div>
            <h2 className="text-sm font-semibold">Roles disponibles</h2>
            <p className="mt-1 text-xs text-muted">
              Consulta los accesos del sistema o crea un perfil para tu empresa.
            </p>
          </div>
          {canManage && (
            <Button onClick={openCreate} className="h-9 gap-2 bg-primary hover:bg-primary-deep">
              <Plus className="size-4" aria-hidden="true" /> Nuevo rol
            </Button>
          )}
        </PanelHeader>
        <PanelHeader className="border-b-0">
          <div className="w-full sm:w-72">
            <SearchInput
              aria-label="Buscar rol"
              placeholder="Buscar por nombre…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <p className="text-sm text-muted sm:ml-auto">{filtered.length} roles</p>
        </PanelHeader>
        <DataTable
          label="Roles y permisos"
          rows={filtered.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE)}
          rowKey={(row) => row.id}
          emptyMessage="No se encontraron roles."
          columns={[
            {
              label: "Rol",
              render: (row) => (
                <>
                  <strong>{row.name}</strong>
                  {row.description && <p className="text-xs text-muted">{row.description}</p>}
                </>
              ),
            },
            {
              label: "Tipo",
              render: (row) => (
                <Badge variant="secondary">{row.custom ? "Personalizado" : "Del sistema"}</Badge>
              ),
            },
            { label: "Permisos", render: (row) => row.permissions.length },
            {
              label: "Estado",
              render: (row) => (
                <Badge variant={row.active ? "success" : "secondary"}>
                  {row.active ? "Activo" : "Inactivo"}
                </Badge>
              ),
            },
            {
              label: "Acciones",
              align: "right",
              render: (row) => (
                <RowActionButton
                  primary
                  icon={Eye}
                  label={"Ver permisos de " + row.name}
                  onSelect={() => {
                    setPermissionSearch("");
                    setSelected(row);
                  }}
                />
              ),
            },
          ]}
        />
        <TablePagination page={currentPage} pageCount={pageCount} setPage={setPage} />
      </Panel>
      <DetailSheet
        open={isCreating || Boolean(selected)}
        title={isCreating ? "Nuevo rol" : (selected?.name ?? "Rol")}
        onClose={close}
        dismissible={!isSaving}
        footer={
          isCreating ? (
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" onClick={close} disabled={isSaving}>
                Cancelar
              </Button>
              <Button
                type="submit"
                form={formId}
                disabled={isSaving || !checked.length}
                className="bg-primary hover:bg-primary-deep"
              >
                {isSaving ? "Guardando…" : "Crear rol"}
              </Button>
            </div>
          ) : undefined
        }
      >
        <form
          id={formId}
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!isCreating || isSaving || !checked.length) return;
            setError("");
            try {
              await onCreateRole({
                name: name.trim(),
                description: description.trim() || undefined,
                permissions: checked,
              });
              setIsCreating(false);
            } catch (error) {
              setError(error instanceof Error ? error.message : "No se pudo crear el rol.");
            }
          }}
        >
          {isCreating && (
            <Panel className="space-y-3 p-4">
              <label className="block space-y-1 text-sm font-medium">
                Nombre del rol
                <Input
                  required
                  minLength={3}
                  maxLength={80}
                  placeholder="Ej. Vendedor de mostrador"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                Descripción opcional
                <Input
                  maxLength={220}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>
            </Panel>
          )}
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {isCreating
                ? `${checked.length} permisos seleccionados`
                : `${available.length} permisos asignados`}
            </p>
            <SearchInput
              aria-label="Buscar permisos"
              placeholder="Buscar permiso…"
              value={permissionSearch}
              onChange={(event) => setPermissionSearch(event.target.value)}
            />
          </div>
          {!groups.size && <p className="text-sm text-muted">No se encontraron permisos.</p>}
          {[...groups].map(([module, codes]) => (
            <Panel key={module} className="p-4">
              <fieldset className="space-y-2">
                <legend className="pb-2 text-sm font-semibold">
                  {moduleLabels[module] ?? module}
                </legend>
                {codes.map((code) =>
                  isCreating ? (
                    <label key={code} className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-blue-700"
                        checked={checked.includes(code)}
                        onChange={(event) =>
                          setChecked(
                            event.target.checked
                              ? [...checked, code]
                              : checked.filter((item) => item !== code),
                          )
                        }
                      />
                      {labelFor(code)}
                    </label>
                  ) : (
                    <p key={code} className="text-sm text-muted">
                      {labelFor(code)}
                    </p>
                  ),
                )}
              </fieldset>
            </Panel>
          ))}
        </form>
      </DetailSheet>
    </div>
  );
};
