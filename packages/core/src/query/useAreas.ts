import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type {
  CalendarWeek,
  CustomArea,
  CustomAreaSummary,
  InsurancePolicy,
  InsurancePolicyInput,
  UpcomingDate,
  Vehicle,
  VehicleInput,
} from './areasApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

/** How far ahead the dashboards look for upcoming dates. */
export const DEFAULT_UPCOMING_DAYS = 90;

export function useVehicles() {
  const { areasApi } = useMealsApi();
  return useQuery<Vehicle[]>({ queryKey: queryKeys.areas.vehicles, queryFn: () => areasApi.listVehicles() });
}

export function useInsurancePolicies() {
  const { areasApi } = useMealsApi();
  return useQuery<InsurancePolicy[]>({ queryKey: queryKeys.areas.policies, queryFn: () => areasApi.listPolicies() });
}

export function useCustomAreas() {
  const { areasApi } = useMealsApi();
  return useQuery<CustomAreaSummary[]>({ queryKey: queryKeys.areas.custom, queryFn: () => areasApi.listCustomAreas() });
}

export function useCustomArea(key: string | undefined) {
  const { areasApi } = useMealsApi();
  return useQuery<CustomArea>({
    queryKey: queryKeys.areas.customArea(key ?? ''),
    queryFn: () => areasApi.getCustomArea(key!),
    enabled: Boolean(key),
  });
}

export function useUpcomingDates(days = DEFAULT_UPCOMING_DAYS) {
  const { areasApi } = useMealsApi();
  return useQuery<UpcomingDate[]>({ queryKey: queryKeys.areas.upcomingFor(days), queryFn: () => areasApi.upcomingDates(days) });
}

export function useCalendarWeek() {
  const { areasApi } = useMealsApi();
  return useQuery<CalendarWeek>({ queryKey: queryKeys.areas.calendarWeek, queryFn: () => areasApi.calendarWeek() });
}

/**
 * A vehicle shows its car policy's renewal, and every dated field feeds the upcoming
 * dates, so a change to either list refreshes both of them and the upcoming dates.
 */
function invalidateCarsAndInsurance(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.areas.vehicles });
  void queryClient.invalidateQueries({ queryKey: queryKeys.areas.policies });
  void queryClient.invalidateQueries({ queryKey: queryKeys.areas.upcoming });
}

/** Saves a vehicle: no id creates one. */
export function useSaveVehicle() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<Vehicle, unknown, { id?: string; input: VehicleInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.updateVehicle(id, input) : areasApi.createVehicle(input)),
    onSuccess: () => invalidateCarsAndInsurance(queryClient),
  });
}

export function useDeleteVehicle() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => areasApi.deleteVehicle(id),
    onSuccess: () => invalidateCarsAndInsurance(queryClient),
  });
}

/** Saves a policy: no id creates one. */
export function useSaveInsurancePolicy() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<InsurancePolicy, unknown, { id?: string; input: InsurancePolicyInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.updatePolicy(id, input) : areasApi.createPolicy(input)),
    onSuccess: () => invalidateCarsAndInsurance(queryClient),
  });
}

export function useDeleteInsurancePolicy() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => areasApi.deletePolicy(id),
    onSuccess: () => invalidateCarsAndInsurance(queryClient),
  });
}

/** The two edits a member makes to an agent-made area. Each returns the whole area. */
export function useEditCustomArea(key: string) {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  const onSuccess = (area: CustomArea) => {
    queryClient.setQueryData(queryKeys.areas.customArea(key), area);
    void queryClient.invalidateQueries({ queryKey: queryKeys.areas.upcoming });
  };
  const setNotes = useMutation<CustomArea, unknown, { blockId: string; text: string }>({
    mutationFn: ({ blockId, text }) => areasApi.setNotes(key, blockId, text),
    onSuccess,
  });
  const setItemDone = useMutation<CustomArea, unknown, { blockId: string; itemId: string; done: boolean }>({
    mutationFn: ({ blockId, itemId, done }) => areasApi.setItemDone(key, blockId, itemId, done),
    onSuccess,
  });
  return { setNotes, setItemDone };
}

export function useDeleteCustomArea() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (key) => areasApi.deleteCustomArea(key),
    onSuccess: (_, key) => {
      queryClient.removeQueries({ queryKey: queryKeys.areas.customArea(key) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.custom });
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.upcoming });
    },
  });
}
