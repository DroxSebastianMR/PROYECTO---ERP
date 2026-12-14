import { RecordCode } from "@/components/ui/record-code";
import { DataTable } from "@/components/ui/data-table";
import { RowActions } from "@/components/ui/row-actions";
import {
  Ban,
  Building2,
  Edit3,
  Eye,
  ShieldAlert,
  Trash2,
  User,
  UserCheck,
  UserMinus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Customer, CustomerStatus } from "@/features/customers/types/customer.types";

interface CustomerTableProps {
  canManage: boolean;
  customers: Customer[];
  onView: (customer: Customer) => void;
  onEdit: (customer: Customer) => void;
  onChangeStatus: (customer: Customer, newStatus: CustomerStatus) => void;
  onDelete: (customer: Customer) => void;
}

export const CustomerTable = ({
  canManage,
  customers,
  onView,
  onEdit,
  onChangeStatus,
  onDelete,
}: CustomerTableProps) => {
  const formatPrice = (val: number) =>
    new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(val);

  const getCategoryBadgeVariant = (
    category: string,
  ): "default" | "secondary" | "outline" | "success" | "warning" | "destructive" => {
    switch (category) {
      case "VIP":
        return "destructive";
      case "MAYORISTA":
        return "default";
      case "CORPORATIVO":
        return "warning";
      case "MINORISTA":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <DataTable
      label="Clientes"
      rows={customers}
      rowKey={(customer) => customer.id}
      emptyMessage="No se encontraron clientes."
      className="min-w-[900px]"
      columns={[
        {
          label: "Código / Cliente",
          className: "whitespace-nowrap",
          render: (customer) => {
            const isEmpresa = customer.customerType === "EMPRESA";
            const displayName = isEmpresa
              ? customer.companyName
              : `${customer.firstName ?? ""} ${customer.lastName ?? ""}`.trim();
            const subName = isEmpresa ? customer.tradeName : customer.email;
            return (
              <div className="flex items-center gap-3">
                <RecordCode>{customer.code}</RecordCode>
                <div>
                  <button
                    type="button"
                    onClick={() => onView(customer)}
                    className="text-left font-semibold text-ink transition hover:text-primary"
                  >
                    {displayName}
                  </button>
                  {subName && (
                    <p className="max-w-[200px] truncate text-xs text-muted">{subName}</p>
                  )}
                </div>
              </div>
            );
          },
        },
        {
          label: "Documento",
          className: "whitespace-nowrap",
          render: (customer) => (
            <span className="font-medium text-ink">
              {customer.documentType}: {customer.documentNumber}
            </span>
          ),
        },
        {
          label: "Tipo",
          className: "whitespace-nowrap",
          render: (customer) =>
            customer.customerType === "EMPRESA" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-ink">
                <Building2 className="h-3 w-3 text-muted" /> Empresa
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                <User className="h-3 w-3 text-primary" /> Pers. Natural
              </span>
            ),
        },
        {
          label: "Contacto",
          className: "whitespace-nowrap text-xs text-muted",
          render: (customer) => {
            const phone =
              customer.customerType === "EMPRESA"
                ? customer.companyPhone
                : customer.mobilePhone || customer.phone;
            return (
              <>
                <div>{phone || "Sin teléfono"}</div>
                <div className="text-muted">{customer.email || customer.companyEmail || "-"}</div>
              </>
            );
          },
        },
        {
          label: "Categoría",
          className: "whitespace-nowrap text-center",
          render: (customer) => (
            <Badge
              variant={getCategoryBadgeVariant(customer.category)}
              className={
                customer.category === "MAYORISTA"
                  ? "bg-primary-soft text-primary hover:bg-primary-soft"
                  : undefined
              }
            >
              {customer.category}
            </Badge>
          ),
        },
        {
          label: "Estado",
          className: "whitespace-nowrap text-center",
          render: (customer) =>
            customer.status === "ACTIVO" ? (
              <Badge variant="success">Activo</Badge>
            ) : customer.status === "INACTIVO" ? (
              <Badge variant="secondary">Inactivo</Badge>
            ) : (
              <Badge variant="destructive">
                <ShieldAlert className="mr-1 inline h-3 w-3" /> Bloqueado
              </Badge>
            ),
        },
        {
          label: "Histórico",
          className: "whitespace-nowrap text-center text-xs",
          render: (customer) =>
            customer.hasOperations ? (
              <span className="inline-flex items-center rounded-md border border-emerald-100 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                {customer.summary.totalSalesCount} ops ({formatPrice(customer.summary.totalSpent)})
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md bg-surface-muted px-2 py-1 text-xs text-muted">
                Sin operaciones
              </span>
            ),
        },
        {
          label: "Acciones",
          align: "right",
          className: "whitespace-nowrap",
          render: (customer) => (
            <RowActions
              label={`Acciones de ${customer.code}`}
              actions={[
                {
                  label: "Ver ficha e historial",
                  inline: true,
                  primary: true,
                  icon: Eye,
                  onSelect: () => onView(customer),
                },
                ...(canManage
                  ? [
                      {
                        label: "Editar cliente",
                        inline: true,
                        icon: Edit3,
                        onSelect: () => onEdit(customer),
                      },
                      ...(customer.status !== "ACTIVO"
                        ? [
                            {
                              label: "Activar cliente",
                              icon: UserCheck,
                              onSelect: () => onChangeStatus(customer, "ACTIVO"),
                            },
                          ]
                        : []),
                      ...(customer.status !== "INACTIVO"
                        ? [
                            {
                              label: "Inactivar cliente",
                              icon: UserMinus,
                              onSelect: () => onChangeStatus(customer, "INACTIVO"),
                            },
                          ]
                        : []),
                      ...(customer.status !== "BLOQUEADO"
                        ? [
                            {
                              label: "Bloquear cliente",
                              icon: Ban,
                              onSelect: () => onChangeStatus(customer, "BLOQUEADO"),
                            },
                          ]
                        : []),
                      {
                        label: "Eliminar cliente",
                        icon: Trash2,
                        onSelect: () => onDelete(customer),
                        destructive: true,
                      },
                    ]
                  : []),
              ]}
            />
          ),
        },
      ]}
    />
  );
};
