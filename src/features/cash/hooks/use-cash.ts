import { useQuery } from "@tanstack/react-query";
import { cashService } from "@/features/cash/services/cash.service";

export const useCash = () => {
  const movements = useQuery({
    queryKey: ["cash", "movements"],
    queryFn: cashService.getMovements,
  });
  return { movements: movements.data?.movements ?? [], isLoading: movements.isLoading };
};
