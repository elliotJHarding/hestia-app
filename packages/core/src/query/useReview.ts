import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';
import type { Brief, FollowUp, ReviewApi } from './reviewApi';

/** This morning's brief. */
export function useBrief() {
  const { reviewApi } = useMealsApi();
  return useQuery<Brief>({ queryKey: queryKeys.brief, queryFn: () => reviewApi.brief() });
}

/** The brief goes at once. If the server did not hear it, the brief comes back. */
export function useCloseBrief() {
  const { reviewApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => reviewApi.closeBrief(),
    onMutate: () =>
      queryClient.setQueryData<Brief>(queryKeys.brief, (brief) => (brief ? { ...brief, lines: [] } : brief)),
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.brief }),
  });
}

/** What Hestia comes back to, the nearest day first, then what is settled. */
export function useFollowUps() {
  const { reviewApi } = useMealsApi();
  return useQuery<FollowUp[]>({ queryKey: queryKeys.followUps, queryFn: () => reviewApi.followUps() });
}

/** Tells Hestia what it needs to know. */
export function useAnswerFollowUp() {
  return useFollowUpChange((api, { id, answer }: { id: string; answer: string }) => api.answerFollowUp(id, answer));
}

/** Hestia does not come back to it. */
export function useEndFollowUp() {
  return useFollowUpChange((api, id: string) => api.endFollowUp(id));
}

function useFollowUpChange<Change>(send: (api: ReviewApi, change: Change) => Promise<FollowUp>) {
  const { reviewApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: Change) => send(reviewApi, change),
    // A failure can mean that Hestia or another member settled it first. The list then shows that.
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.followUps }),
  });
}
