import { httpClient } from "@/lib/api/http-client";
import type { CashMovementsResponse } from "@/features/cash/types/cash.types";

export const cashService = {
  getMovements: () => httpClient<CashMovementsResponse>("/cash/movements"),
};
