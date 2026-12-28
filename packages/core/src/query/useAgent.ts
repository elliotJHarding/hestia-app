import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AgentConnection, AgentPairing } from './agentApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

const WHILE_IT_CHANGES_MS = 3000;

/** The agent's side of the setup happens somewhere else, so this asks again until there is nothing to wait for. */
export function useAgentConnection() {
  const { agentApi } = useMealsApi();
  const queryClient = useQueryClient();
  const agent = useQuery<AgentConnection>({
    queryKey: queryKeys.agent,
    queryFn: () => agentApi.status(),
    refetchInterval: ({ state: { data } }) =>
      data && ['WAITING', 'SETTING_UP', 'CHECKING'].includes(data.state) ? WHILE_IT_CHANGES_MS : false,
  });

  // The household's status says whether the agent works, and it must not lag behind.
  const connected = agent.data?.state === 'CONNECTED';
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.household });
  }, [connected, queryClient]);
  return agent;
}

function useAgentChange<Input, Output>(change: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.agent });
      void queryClient.invalidateQueries({ queryKey: queryKeys.household });
    },
  });
}

export function useStartAgentPairing() {
  const { agentApi } = useMealsApi();
  return useAgentChange<void, AgentPairing>(() => agentApi.startPairing());
}

export function useAgentKeys() {
  const { agentApi } = useMealsApi();
  return useAgentChange((code: string) => agentApi.keys(code));
}

export function useSaveAgentAddress() {
  const { agentApi } = useMealsApi();
  return useAgentChange((url: string) => agentApi.saveAddress(url));
}

export function useCheckAgent() {
  const { agentApi } = useMealsApi();
  return useAgentChange<void, AgentConnection>(() => agentApi.checkAgain());
}

export function useDisconnectAgent() {
  const { agentApi } = useMealsApi();
  return useAgentChange<void, void>(() => agentApi.disconnect());
}
