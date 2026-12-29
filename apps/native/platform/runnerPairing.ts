import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRandomBytes } from 'expo-crypto';
import { readPairingLink, useRandomSource as setRandomSource, type Pairing } from '@meals_client/live';
import { deleteItemAsync, getItemAsync, setItemAsync } from './secureStore';

setRandomSource(getRandomBytes);

/**
 * The keys of the household's browser, from its QR code. They stay in this phone's secure storage. hestia-server never
 * gets them, because with them it could read what the member types in the live view.
 */
const STORED = 'hestia.runnerPairing';
const QUERY = ['runner-pairing'] as const;

/** Null when this phone is not paired. */
export function useRunnerPairing() {
  return useQuery<Pairing | null>({ queryKey: QUERY, queryFn: async () => readPairing(await getItemAsync(STORED)) });
}

export function usePairWithRunner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (link: string) => {
      if (!readPairing(link)) throw new Error('Not a pairing code');
      await setItemAsync(STORED, link.trim());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY }),
  });
}

export function useForgetRunner() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteItemAsync(STORED),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY }),
  });
}

const readPairing = (link: string | null) => (link ? readPairingLink(link) : null);
