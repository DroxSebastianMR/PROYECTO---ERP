import { httpClient } from "@/lib/api/http-client";
import type { CashMovementsResponse, CurrentCash } from "@/features/cash/types/cash.types";

export const cashService = {
  getCurrent: () => httpClient<CurrentCash>("/cash/current"),
  getMovements: () => httpClient<CashMovementsResponse>("/cash/movements"),
  createMovement: (input: {
    type: "INCOME" | "EXPENSE";
    description: string;
    amount: number;
    paymentMethod: "CASH" | "BANK_TRANSFER" | "CARD" | "YAPE_PLIN";
  }) => httpClient("/cash/movements", { method: "POST", body: JSON.stringify(input) }),
};
