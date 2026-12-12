import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";

import { useToast } from "@/components/ui/toast";
import { CustomerFormModal } from "@/features/customers/components/customer-form-modal";
import { customerService } from "@/features/customers/services/customer.service";

export const NewCustomerPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { mutateAsync, isPending } = useMutation({ mutationFn: customerService.createCustomer });
  const close = () => navigate(PATHS.APP.CUSTOMERS);

  return (
    <div className="space-y-4 p-4 sm:p-[var(--cloud-page-gutter)]">
      <Link
        to={PATHS.APP.CUSTOMERS}
        className="inline-flex items-center gap-2 text-sm font-medium text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Volver a clientes
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Nuevo cliente</h1>
        <p className="mt-1 text-sm text-muted">Registra una persona natural o una empresa.</p>
      </header>
      
        <CustomerFormModal
          presentation="page"
          isOpen
          mode="create"
          initialData={null}
          isSubmitting={isPending}
          onClose={close}
          onLookupDocument={customerService.lookupDocument}
          onSubmit={async (input) => {
            await mutateAsync(input);
            void queryClient.invalidateQueries({ queryKey: ["customers"] });
            toast.success("Cliente registrado.");
            close();
          }}
        />
      
    </div>
  );
};
