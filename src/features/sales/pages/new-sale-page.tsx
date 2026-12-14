import { useNavigate } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";
import { NewSaleForm } from "@/features/sales/components/new-sale-form";
import { useSales } from "@/features/sales/hooks/use-sales";

export const NewSalePage = () => {
  const navigate = useNavigate();
  const {
    products,
    catalogState,
    customers,
    warehouses,
    isSubmitting,
    isCreatingCustomer,
    handleCreateSale,
    handleCreateCustomer,
    handleLookupCustomerDocument,
  } = useSales({ pos: true });
  // The seller always sells from the principal warehouse; there is no warehouse choice in POS.
  const primaryWarehouse = warehouses.find((warehouse) => warehouse.isPrimary) ?? warehouses[0];
  const saleWarehouses = primaryWarehouse ? [primaryWarehouse] : warehouses;

  return (
    <NewSaleForm
      onCancel={() => navigate(PATHS.APP.SALES)}
      onSubmit={handleCreateSale}
      onComplete={() => navigate(PATHS.APP.SALES)}
      onCreateCustomer={handleCreateCustomer}
      onLookupCustomerDocument={handleLookupCustomerDocument}
      isSubmitting={isSubmitting}
      isCreatingCustomer={isCreatingCustomer}
      products={products}
      catalogState={catalogState}
      customers={customers}
      warehouses={saleWarehouses}
    />
  );
};
