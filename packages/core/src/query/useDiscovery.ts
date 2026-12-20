import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DiscoveryStatus } from './discoveryApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

export function useDiscoveryStatus() {
  const { discoveryApi } = useMealsApi();
  return useQuery<DiscoveryStatus>({ queryKey: queryKeys.discovery, queryFn: () => discoveryApi.status() });
}

export function useStartDiscovery() {
  const { discoveryApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => discoveryApi.start(),
    onSuccess: (conversation) => {
      queryClient.setQueryData(queryKeys.chat.conversation(conversation.id), conversation);
      void queryClient.invalidateQueries({ queryKey: queryKeys.discovery });
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}
