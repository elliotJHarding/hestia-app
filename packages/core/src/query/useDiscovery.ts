import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isDiscoveryRunning, type DiscoveryStatus } from './discoveryApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

/** While a run works, the status updates every 15 seconds, so the progress moves on its own. */
const RUNNING_REFRESH_MS = 15_000;

export function useDiscoveryStatus() {
  const { discoveryApi } = useMealsApi();
  return useQuery<DiscoveryStatus>({
    queryKey: queryKeys.discovery,
    queryFn: () => discoveryApi.status(),
    refetchInterval: (query) => (query.state.data && isDiscoveryRunning(query.state.data) ? RUNNING_REFRESH_MS : false),
  });
}

export function useStartDiscovery() {
  const { discoveryApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => discoveryApi.start(),
    onSuccess: (status) => {
      queryClient.setQueryData(queryKeys.discovery, status);
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}
