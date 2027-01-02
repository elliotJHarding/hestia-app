import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FactsApi, HouseholdFact } from './factsApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

/** What Hestia found out for the forms of websites. */
export function useFacts() {
  const { factsApi } = useMealsApi();
  return useQuery<HouseholdFact[]>({ queryKey: queryKeys.facts, queryFn: () => factsApi.list() });
}

export function useConfirmFact() {
  return useFactChange((api, { id, value }: { id: string; value: string }) => api.confirm(id, value));
}

export function useRemoveFact() {
  return useFactChange((api, id: string) => api.remove(id));
}

function useFactChange<Change, Result>(send: (api: FactsApi, change: Change) => Promise<Result>) {
  const { factsApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: Change) => send(factsApi, change),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.facts }),
  });
}
