import { useId, useState, type FormEvent } from "react";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import {
  ROLE_LABELS,
  type AccessRoleDefinition,
  type CreateUserInput,
  type ManagedUserRole,
} from "@/features/users/types/user.types";

type Props = {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateUserInput) => Promise<unknown>;
  accessRoles: AccessRoleDefinition[];
};

const emptyForm: CreateUserInput = {
  fullName: "",
  email: "",
  password: "",
  role: "SALES_PURCHASING",
  permissions: [],
};

export function UserFormModal({ isOpen, isSubmitting, onClose, onSubmit, accessRoles }: Props) {
  const formId = useId();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const close = () => {
    setForm(emptyForm);
    setError("");
    onClose();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError("");
    try {
      await onSubmit({
        ...form,
        personalEmail: form.personalEmail?.trim() || undefined,
        dni: form.dni?.trim() || undefined,
      });
      setForm(emptyForm);
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo crear el usuario.");
    }
  };

  return (
    <DetailSheet
      open={isOpen}
      onClose={close}
      dismissible={!isSubmitting}
      title="Nuevo usuario"
      footer={
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="bg-primary hover:bg-primary-deep"
          >
            {isSubmitting ? "Creando…" : "Crear usuario"}
          </Button>
        </div>
      }
    >
      <Panel className="p-4">
        <form id={formId} onSubmit={submit} className="space-y-4">
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <label className="block space-y-1 text-sm font-medium">
            Nombre completo
            <Input
              required
              minLength={3}
              maxLength={120}
              autoComplete="name"
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
            />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            Correo de acceso
            <Input
              required
              type="email"
              maxLength={160}
              autoComplete="off"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            Contraseña inicial
            <Input
              required
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            Rol operativo
            <Select
              value={form.role}
              onChange={(event) =>
                setForm({
                  ...form,
                  role: event.target.value as ManagedUserRole,
                  accessRoleId: undefined,
                })
              }
            >
              {Object.entries(ROLE_LABELS).map(([role, label]) => (
                <option key={role} value={role}>
                  {label}
                </option>
              ))}
            </Select>
          </label>
          {form.role !== "ADMIN" && accessRoles.some(({ isActive }) => isActive) && (
            <label className="block space-y-1 text-sm font-medium">
              Permisos de acceso
              <Select
                value={form.accessRoleId ?? ""}
                onChange={(event) =>
                  setForm({ ...form, accessRoleId: event.target.value || undefined })
                }
              >
                <option value="">Predeterminados del rol operativo</option>
                {accessRoles
                  .filter(({ isActive }) => isActive)
                  .map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
              </Select>
            </label>
          )}
          <details className="border-t border-line pt-3 text-sm">
            <summary className="cursor-pointer text-muted">
              Datos opcionales de recuperación
            </summary>
            <label className="mt-3 block space-y-1 font-medium">
              Correo personal
              <Input
                type="email"
                maxLength={160}
                value={form.personalEmail ?? ""}
                onChange={(event) => setForm({ ...form, personalEmail: event.target.value })}
              />
            </label>
            <label className="mt-3 block space-y-1 font-medium">
              DNI
              <Input
                inputMode="numeric"
                pattern="[0-9]{8}"
                maxLength={8}
                value={form.dni ?? ""}
                onChange={(event) =>
                  setForm({ ...form, dni: event.target.value.replace(/\D/g, "") })
                }
              />
            </label>
          </details>
        </form>
      </Panel>
    </DetailSheet>
  );
}
