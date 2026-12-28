import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { HouseholdStatus, InvitePreview } from './householdApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

export function useHouseholdStatus(enabled = true) {
  const { householdApi } = useMealsApi();
  return useQuery<HouseholdStatus>({ queryKey: queryKeys.household, queryFn: () => householdApi.status(), enabled });
}

export function useInvitePreview(code: string | undefined) {
  const { householdApi } = useMealsApi();
  return useQuery<InvitePreview>({
    queryKey: queryKeys.invite(code ?? ''),
    queryFn: () => householdApi.preview(code!),
    enabled: !!code,
  });
}

/** The household's data is then the member's too, so everything on screen loads again. */
export function useAcceptInvite() {
  const { householdApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      await householdApi.accept(code);
      return householdApi.status();
    },
    onSuccess: (status) => {
      queryClient.setQueryData(queryKeys.household, status);
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.familyGroup });
      void queryClient.invalidateQueries({ queryKey: queryKeys.discovery });
      void queryClient.invalidateQueries({ queryKey: queryKeys.questions });
    },
  });
}

export function useFinishWelcome() {
  const { householdApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => householdApi.welcomed(),
    onSuccess: () =>
      queryClient.setQueryData<HouseholdStatus>(queryKeys.household, (status) => status && { ...status, needsWelcome: false }),
  });
}

export function useInviteToHousehold() {
  const { householdApi } = useMealsApi();
  return useMutation({ mutationFn: () => householdApi.invite() });
}

/** For the operator only. */
export function useOpenHousehold() {
  const { householdApi } = useMealsApi();
  return useMutation({ mutationFn: () => householdApi.open() });
}
