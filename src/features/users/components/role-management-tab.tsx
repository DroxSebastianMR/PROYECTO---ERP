import { useState } from "react";
import { Check, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Input } from "@/components/ui/input";
import {
  ROLE_LABELS,
  type AccessRoleDefinition,
  type ManagedUserRole,
  type UserRoleDefinition,
} from "@/features/users/types/user.types";
import { PERMISSION_LABELS, type Permission } from "@/lib/permissions";

type Props = {
  roles: UserRoleDefinition[];
  permissions: string[];
  accessRoles: AccessRoleDefinition[];
  isSaving: boolean;
  onUpdateRole: (role: ManagedUserRole, permissions: string[]) => Promise<unknown>;
  onCreateRole: (input: {
    name: string;
    description?: string;
    permissions: string[];
  }) => Promise<unknown>;
};

export const RoleManagementTab = ({
  roles,
  permissions,
  accessRoles,
  isSaving,
  onUpdateRole,
  onCreateRole,
}: Props) => {
  const [selectedRole, setSelectedRole] = useState<ManagedUserRole>("SALES_PURCHASING");
  const [draft, setDraft] = useState<string[] | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [customPermissions, setCustomPermissions] = useState<string[]>([]);
  const selected = roles.find((role) => role.role === selectedRole);
  const currentPermissions = draft ?? selected?.permissions ?? [];
  const toggle = (value: string) =>
    setDraft((current) => {
      const values = current ?? selected?.permissions ?? [];
      return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
    });
  const selectRole = (role: ManagedUserRole) => {
    setSelectedRole(role);
    setDraft(null);
  };
  const saveDefaults = async () => {
    await onUpdateRole(selectedRole, currentPermissions);
    setDraft(null);
  };
  const createRole = async () => {
    await onCreateRole({
      name,
      description: description || undefined,
      permissions: customPermissions,
    });
    setName("");
    setDescription("");
    setCustomPermissions([]);
  };
  return (
    <div className="space-y-5">
      <Panel className="p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
              <ShieldCheck className="h-5 w-5 text-primary" /> Roles base del sistema
            </h2>
            <p className="mt-1 text-sm text-muted">
              Define los permisos predeterminados de cada rol operativo.
            </p>
          </div>
          <Button onClick={() => void saveDefaults()} disabled={isSaving || draft === null}>
            Guardar permisos
          </Button>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="flex gap-1 overflow-x-auto rounded-xl bg-surface-muted p-1 lg:flex-col">
            {roles.map((role) => (
              <button
                key={role.role}
                type="button"
                aria-pressed={selectedRole === role.role}
                onClick={() => selectRole(role.role)}
                className={`shrink-0 rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${selectedRole === role.role ? "bg-surface text-primary shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {ROLE_LABELS[role.role]}
              </button>
            ))}
          </div>
          <div>
            <p className="mb-3 text-sm font-medium text-ink">
              Permisos de {ROLE_LABELS[selectedRole]}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {permissions.map((permission) => (
                <label
                  key={permission}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-sm text-ink hover:border-blue-200 hover:bg-blue-50"
                >
                  <input
                    type="checkbox"
                    checked={currentPermissions.includes(permission)}
                    onChange={() => toggle(permission)}
                    className="h-4 w-4 rounded border-slate-300 text-primary"
                  />
                  {PERMISSION_LABELS[permission as Permission] ?? permission}
                </label>
              ))}
            </div>
          </div>
        </div>
      </Panel>
      <Panel className="p-4">
        <h2 className="text-lg font-semibold text-ink">Crear rol personalizado</h2>
        <p className="mt-1 text-sm text-muted">
          Crea perfiles reutilizables para vincularlos a usuarios en la siguiente etapa.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej. Cajero"
          />
          <Input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Descripción opcional"
          />
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {permissions.map((permission) => (
            <label
              key={permission}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink"
            >
              <input
                type="checkbox"
                checked={customPermissions.includes(permission)}
                onChange={() =>
                  setCustomPermissions((current) =>
                    current.includes(permission)
                      ? current.filter((item) => item !== permission)
                      : [...current, permission],
                  )
                }
                className="h-4 w-4 rounded border-slate-300 text-primary"
              />
              {PERMISSION_LABELS[permission as Permission] ?? permission}
            </label>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={() => void createRole()} disabled={isSaving || name.trim().length < 3}>
            <Plus className="mr-2 h-4 w-4" />
            Crear rol
          </Button>
        </div>
      </Panel>
      {accessRoles.length > 0 && (
        <Panel className="p-4">
          <h2 className="font-semibold text-ink">Roles personalizados creados</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {accessRoles.map((role) => (
              <div key={role.id} className="rounded-xl border border-line p-4">
                <p className="font-semibold text-ink">
                  {role.name} <span className="ml-2 font-mono text-xs text-muted">{role.code}</span>
                </p>
                <p className="mt-1 text-sm text-muted">{role.description || "Sin descripción"}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Check className="h-3.5 w-3.5" />
                  {role.permissions.length} permisos configurados
                </p>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
};
