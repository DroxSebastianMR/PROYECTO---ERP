import { useAuth } from "@/features/auth/hooks/use-auth";
import { RowActionButton } from "@/components/ui/row-actions";
import { useUrlSection } from "@/app/router/hooks/use-url-section";
import { ModuleHeader } from "@/components/ui/module-header";
import { useMemo, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Eye,
  Mail,
  LockKeyhole,
  Plus,
  RefreshCw,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { MetricCard, Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { SectionNav } from "@/components/ui/section-nav";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useUsers } from "@/features/users/hooks/use-users";
import { UserFormModal } from "@/features/users/components/user-form-modal";
import { RoleManagementTab } from "@/features/users/components/role-management-tab";
import { ROLE_LABELS, type ManagedUserRole } from "@/features/users/types/user.types";
import { hasPermission, PERMISSION_LABELS, type Permission } from "@/lib/permissions";

const moduleSections = [
  { id: "users", label: "Usuarios", icon: UsersRound },
  { id: "roles", label: "Roles y permisos", icon: ShieldCheck },
] as const;

const dateFormat = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" });

export const UsersPage = () => {
  const state = useUsers();
  const { user: actor } = useAuth();
  const canManage = actor?.role === "ADMIN" && hasPermission(actor.permissions, "users.manage");
  const [assignmentError, setAssignmentError] = useState("");
  const [moduleTab, setModuleTab] = useUrlSection("users", ["users", "roles"]);
  const [permissionsTab, setPermissionsTab] = useState<"role" | "additional" | "recovery">("role");
  const [additionalPermissionsDraft, setAdditionalPermissionsDraft] = useState<string[]>([]);
  const [permissionsSaved, setPermissionsSaved] = useState(false);
  const [recoveryDraft, setRecoveryDraft] = useState({ personalEmail: "", dni: "" });
  const [recoverySaved, setRecoverySaved] = useState(false);
  const rolePermissions = useMemo(
    () =>
      state.permissionsUser?.permissions.filter(
        (permission) => !state.permissionsUser?.additionalPermissions.includes(permission),
      ) ?? [],
    [state.permissionsUser],
  );
  const availableAdditionalPermissions = useMemo(
    () => state.permissions.filter((permission) => !rolePermissions.includes(permission)),
    [rolePermissions, state.permissions],
  );

  const changeRole = async (user: NonNullable<typeof state.permissionsUser>, value: string) => {
    setAssignmentError("");
    try {
      await state.updateUser(
        user.id,
        value.startsWith("custom:")
          ? { accessRoleId: value.slice(7) }
          : { role: value as ManagedUserRole, accessRoleId: null },
      );
    } catch (error) {
      setAssignmentError(error instanceof Error ? error.message : "No se pudo asignar el rol.");
    }
  };
  const openPermissions = (user: NonNullable<typeof state.permissionsUser>) => {
    setDetailError("");
    setPermissionsTab("role");
    setAdditionalPermissionsDraft(user.additionalPermissions);
    setPermissionsSaved(false);
    setRecoveryDraft({ personalEmail: user.personalEmail ?? "", dni: user.dni ?? "" });
    setRecoverySaved(false);
    state.setPermissionsUser(user);
  };

  const [detailError, setDetailError] = useState("");
  const saveAdditionalPermissions = async () => {
    const user = state.permissionsUser;
    if (!user) return;

    setDetailError("");
    try {
      state.setPermissionsUser(
        await state.updateUser(user.id, { permissions: additionalPermissionsDraft }),
      );
      setPermissionsSaved(true);
    } catch (error) {
      setDetailError(
        error instanceof Error ? error.message : "No se pudieron guardar los permisos.",
      );
    }
  };
  const saveRecoveryDetails = async () => {
    const user = state.permissionsUser;
    if (!user) return;
    setDetailError("");
    try {
      state.setPermissionsUser(
        await state.updateUser(user.id, {
          personalEmail: recoveryDraft.personalEmail.trim() || null,
          dni: recoveryDraft.dni || null,
        }),
      );
      setRecoverySaved(true);
    } catch (error) {
      setDetailError(error instanceof Error ? error.message : "No se pudieron guardar los datos.");
    }
  };
  const metrics = useMemo(
    () => ({
      active: state.allUsers.filter((item) => item.isActive).length,
      admins: state.allUsers.filter((item) => item.role === "ADMIN" && item.isActive).length,
      operational: state.allUsers.filter(
        (item) => item.role === "SALES_PURCHASING" && item.isActive,
      ).length,
    }),
    [state.allUsers],
  );
  if (state.isLoading)
    return (
      <div
        role="status"
        className="flex items-center gap-2 p-4 text-sm text-muted sm:p-[var(--erp-page-gutter)]"
      >
        <RefreshCw className="mr-2 h-4 w-4 animate-spin text-blue-600" />
        Cargando usuarios...
      </div>
    );
  return (
    <div className="space-y-4 p-4 sm:p-[var(--erp-page-gutter)]">
      <ModuleHeader
        title="Usuarios y permisos"
        description="Administra accesos de vendedores, contadores y administradores."
      >
        {moduleTab === "users" && canManage && (
          <Button
            onClick={() => state.setIsFormOpen(true)}
            className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
          >
            <Plus className="size-4" aria-hidden="true" />
            Nuevo usuario
          </Button>
        )}
      </ModuleHeader>
      <SectionNav
        label="Secciones de usuarios"
        items={moduleSections}
        active={moduleTab}
        onChange={setModuleTab}
      />
      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-line bg-surface p-4 text-sm text-danger"
        >
          {state.error}
        </div>
      )}
      {moduleTab === "users" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <MetricCard
              title="Usuarios activos"
              icon={<UsersRound className="size-5" />}
              value={metrics.active}
            />
            <MetricCard
              title="Administradores activos"
              icon={<ShieldCheck className="size-5" />}
              value={metrics.admins}
            />
            <MetricCard
              title="Vendedores activos"
              icon={<BadgeCheck className="size-5" />}
              value={metrics.operational}
            />
          </div>
          <Panel>
            <PanelHeader className="border-b-0">
              <div className="w-full sm:w-72">
                <SearchInput
                  aria-label="Buscar usuarios"
                  value={state.search}
                  onChange={(event) => state.setSearch(event.target.value)}
                  placeholder="Buscar por nombre o correo…"
                />
              </div>
              <Select
                aria-label="Filtrar por rol"
                value={state.role}
                onChange={(event) => state.setRole(event.target.value as ManagedUserRole | "ALL")}
                className="h-9 border-line bg-surface sm:w-48"
              >
                <option value="ALL">Todos los roles</option>
                {Object.entries(ROLE_LABELS).map(([role, label]) => (
                  <option key={role} value={role}>
                    {label}
                  </option>
                ))}
              </Select>
              <span role="status" className="text-sm text-muted sm:ml-auto">
                Mostrando {state.users.length} de {state.allUsers.length} usuarios
              </span>
            </PanelHeader>
            <DataTable
              label="Usuarios"
              rows={state.users}
              rowKey={(user) => user.id}
              className="min-w-[660px]"
              emptyMessage="No se encontraron usuarios."
              columns={[
                {
                  label: "Usuario",
                  render: (user) => (
                    <div className="flex items-center gap-3">
                      <InitialsAvatar name={user.fullName} />
                      <div>
                        <p className="font-semibold">{user.fullName}</p>
                        <p className="text-muted">{user.email}</p>
                      </div>
                    </div>
                  ),
                },
                {
                  label: "Rol",
                  render: (user) => (
                    <select
                      aria-label={`Rol de ${user.fullName}`}
                      value={user.accessRole ? "custom:" + user.accessRole.id : user.role}
                      disabled={state.isSubmitting || !canManage || actor?.id === user.id}
                      onChange={(event) => void changeRole(user, event.target.value)}
                      className="h-9 max-w-full rounded-lg border border-line bg-surface px-2 text-sm text-ink focus-visible:outline-primary"
                    >
                      {Object.entries(ROLE_LABELS).map(([role, label]) => (
                        <option key={role} value={role}>
                          {label}
                        </option>
                      ))}
                      {user.role !== "ADMIN" && (
                        <optgroup label="Personalizados">
                          {state.accessRoles
                            .filter(({ isActive }) => isActive)
                            .map(({ id, name }) => (
                              <option key={id} value={"custom:" + id}>
                                {name}
                              </option>
                            ))}
                        </optgroup>
                      )}
                    </select>
                  ),
                },
                {
                  label: "Estado",
                  render: (user) => (
                    <button
                      type="button"
                      aria-label={`${user.isActive ? "Desactivar" : "Activar"} a ${user.fullName}`}
                      onClick={() => void state.updateUser(user.id, { isActive: !user.isActive })}
                      disabled={state.isSubmitting || !canManage}
                      className="rounded-full focus-visible:outline-primary disabled:opacity-50"
                    >
                      <Badge variant={user.isActive ? "success" : "secondary"}>
                        {user.isActive ? "Activo" : "Inactivo"}
                      </Badge>
                    </button>
                  ),
                },
                {
                  label: "Último acceso",
                  className: "whitespace-nowrap text-muted",
                  render: (user) =>
                    user.lastLoginAt
                      ? dateFormat.format(new Date(user.lastLoginAt))
                      : "Sin ingreso",
                },
                {
                  label: "Acciones",
                  align: "right",
                  render: (user) => (
                    <RowActionButton
                      primary
                      icon={Eye}
                      label={"Permisos de " + user.fullName}
                      onSelect={() => openPermissions(user)}
                    />
                  ),
                },
              ]}
            />
          </Panel>
        </>
      ) : (
        <RoleManagementTab
          roles={state.roles}
          permissions={state.permissions}
          accessRoles={state.accessRoles}
          isSaving={state.isSubmitting}
          canManage={canManage}
          onCreateRole={state.createAccessRole}
        />
      )}
      {assignmentError && (
        <p role="alert" className="text-sm text-danger">
          {assignmentError}
        </p>
      )}
      <UserFormModal
        isOpen={state.isFormOpen}
        onClose={() => state.setIsFormOpen(false)}
        onSubmit={state.createUser}
        isSubmitting={state.isSubmitting}
        accessRoles={state.accessRoles}
      />
      <DetailSheet
        open={!!state.permissionsUser}
        onClose={() => state.setPermissionsUser(null)}
        title={`Permisos de ${state.permissionsUser?.fullName ?? ""}`}
      >
        <div className="space-y-5">
          {detailError && (
            <p role="alert" className="text-sm text-danger">
              {detailError}
            </p>
          )}
          <SectionNav
            label="Detalle de permisos"
            active={permissionsTab}
            onChange={setPermissionsTab}
            items={[
              {
                id: "role",
                icon: LockKeyhole,
                label: `Permisos del rol (${rolePermissions.length})`,
              },
              {
                id: "additional",
                icon: Plus,
                label: `Acciones adicionales (${state.permissionsUser?.additionalPermissions.length ?? 0})`,
              },
              { id: "recovery", icon: Mail, label: "Recuperación" },
            ]}
          />

          {permissionsTab === "role" ? (
            <div>
              <p className="mb-3 text-sm text-muted">
                Estos accesos los recibe por su rol y no se pueden quitar desde este usuario.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {rolePermissions.map((permission) => (
                  <div
                    key={permission}
                    className="flex items-center gap-3 rounded-lg border border-line bg-surface-muted px-3 py-3 text-sm text-muted"
                  >
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    <span className="font-medium text-ink">
                      {PERMISSION_LABELS[permission as Permission] ?? permission}
                    </span>
                    <span className="ml-auto shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Por rol
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : permissionsTab === "additional" ? (
            <div>
              <p className="mb-3 text-sm text-muted">
                Agrega acciones puntuales sin modificar los permisos base del rol.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {availableAdditionalPermissions.map((permission) => (
                  <label
                    key={permission}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-surface px-3 py-3 text-sm text-ink transition hover:border-blue-200 hover:bg-blue-50"
                  >
                    <input
                      type="checkbox"
                      checked={additionalPermissionsDraft.includes(permission)}
                      disabled={state.isSubmitting || !canManage}
                      onChange={(event) => {
                        setPermissionsSaved(false);
                        setAdditionalPermissionsDraft((permissions) =>
                          event.target.checked
                            ? [...permissions, permission]
                            : permissions.filter((item) => item !== permission),
                        );
                      }}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600"
                    />
                    {PERMISSION_LABELS[permission as Permission] ?? permission}
                  </label>
                ))}
              </div>
              {!availableAdditionalPermissions.length && (
                <p className="rounded-lg bg-surface-muted p-4 text-center text-sm text-muted">
                  Este rol ya incluye todas las acciones disponibles.
                </p>
              )}
              {!!availableAdditionalPermissions.length && (
                <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
                  {permissionsSaved && (
                    <span className="text-xs font-medium text-emerald-700">
                      Permisos guardados correctamente.
                    </span>
                  )}
                  <Button
                    type="button"
                    onClick={() => void saveAdditionalPermissions()}
                    disabled={state.isSubmitting || !canManage}
                  >
                    {state.isSubmitting ? "Guardando..." : "Guardar permisos"}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-line bg-surface-muted p-4">
              <div>
                <p className="font-semibold text-ink">Datos de recuperación</p>
                <p className="mt-1 text-sm text-muted">
                  El enlace de recuperación se enviará únicamente al correo personal registrado.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-ink">
                  Correo personal
                  <Input
                    type="email"
                    disabled={!canManage}
                    value={recoveryDraft.personalEmail}
                    onChange={(event) => {
                      setRecoverySaved(false);
                      setRecoveryDraft((draft) => ({
                        ...draft,
                        personalEmail: event.target.value,
                      }));
                    }}
                    placeholder="nombre@gmail.com"
                    className="mt-1.5"
                  />
                </label>
                <label className="text-sm font-medium text-ink">
                  DNI
                  <Input
                    inputMode="numeric"
                    disabled={!canManage}
                    maxLength={8}
                    value={recoveryDraft.dni}
                    onChange={(event) => {
                      setRecoverySaved(false);
                      setRecoveryDraft((draft) => ({
                        ...draft,
                        dni: event.target.value.replace(/\D/g, ""),
                      }));
                    }}
                    placeholder="8 dígitos"
                    className="mt-1.5"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
                {recoverySaved && (
                  <span className="text-xs font-medium text-emerald-700">
                    Datos de recuperación guardados.
                  </span>
                )}
                <Button
                  type="button"
                  onClick={() => void saveRecoveryDetails()}
                  disabled={
                    state.isSubmitting ||
                    !canManage ||
                    (recoveryDraft.dni.length > 0 && recoveryDraft.dni.length !== 8)
                  }
                >
                  {state.isSubmitting ? "Guardando..." : "Guardar datos"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DetailSheet>
    </div>
  );
};
