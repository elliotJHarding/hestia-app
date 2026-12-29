import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './keys';
import type { Preference, PreferencesApi } from './preferencesApi';
import { useMealsApi } from './provider';

/** What Hestia knows about how the members like things, and what it suggests. */
export function usePreferences() {
  const { preferencesApi } = useMealsApi();
  return useQuery<Preference[]>({ queryKey: queryKeys.preferences, queryFn: () => preferencesApi.list() });
}

export function useAcceptPreference() {
  return usePreferenceChange((api, id: string) => api.accept(id));
}

export function useCorrectPreference() {
  return usePreferenceChange((api, { id, text }: { id: string; text: string }) => api.correct(id, text));
}

/** Turns down a suggestion, or makes Hestia forget. */
export function useRemovePreference() {
  return usePreferenceChange((api, id: string) => api.remove(id));
}

function usePreferenceChange<Change, Result>(send: (api: PreferencesApi, change: Change) => Promise<Result>) {
  const { preferencesApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: Change) => send(preferencesApi, change),
    // A failure can mean that another member decided first. The list then shows that.
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.preferences }),
  });
}
