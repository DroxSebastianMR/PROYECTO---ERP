import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cashService } from "@/features/cash/services/cash.service";

const KEY = ["cash"] as const;
export const useCash = () => {
  const client = useQueryClient();
  const current = useQuery({
    queryKey: [...KEY, "current"],
    queryFn: cashService.getCurrent,
    refetchInterval: 30_000,
  });
  const movements = useQuery({
    queryKey: [...KEY, "movements"],
    queryFn: cashService.getMovements,
    refetchInterval: 30_000,
  });
  const refresh = () => {
    // La mutación responde de inmediato; React Query sincroniza los datos en segundo plano.
    void client.invalidateQueries({ queryKey: KEY });
    void client.invalidateQueries({ queryKey: ["sales"] });
  };
  const createMovement = useMutation({
    mutationFn: cashService.createMovement,
    onSuccess: refresh,
  });
  return {
    current: current.data,
    movements: movements.data?.movements ?? [],
    isLoading: current.isLoading || movements.isLoading,
    isSaving: createMovement.isPending,
    createMovement: createMovement.mutateAsync,
  };
};
