import { useRouter } from 'expo-router';
import { useBills, useHouseItems, useInsurancePolicies, useTrips, useVehicles, type Todo } from '@meals_client/core';

/**
 * For a list of todos from all areas: the name of what each todo is about, and the screen that opens it.
 * A todo about a car opens the car; about a policy, the policy; about a house item, the item;
 * about a bill, the bill; about a trip, the trip.
 */
export function useTodoLinks() {
  const router = useRouter();
  const { data: vehicles } = useVehicles();
  const { data: policies } = useInsurancePolicies();
  const { data: houseItems } = useHouseItems();
  const { data: bills } = useBills();
  const { data: trips } = useTrips();
  const aboutOf = (todo: Todo): string | null =>
    vehicles?.find((vehicle) => vehicle.id === todo.vehicleId)?.name ??
    policies?.find((policy) => policy.id === todo.policyId)?.name ??
    houseItems?.find((item) => item.id === todo.houseItemId)?.name ??
    bills?.find((bill) => bill.id === todo.billId)?.name ??
    trips?.find((trip) => trip.id === todo.tripId)?.name ??
    null;
  const openOf = (todo: Todo): (() => void) | undefined => {
    if (todo.vehicleId) return () => router.push({ pathname: '/cars/[id]', params: { id: todo.vehicleId! } });
    if (todo.policyId) return () => router.push({ pathname: '/insurance/[id]', params: { id: todo.policyId! } });
    if (todo.houseItemId) return () => router.push({ pathname: '/house/item', params: { id: todo.houseItemId! } });
    if (todo.billId) return () => router.push({ pathname: '/bills/[id]', params: { id: todo.billId! } });
    if (todo.tripId) return () => router.push({ pathname: '/holidays/[id]', params: { id: todo.tripId! } });
    return undefined;
  };
  return { aboutOf, openOf };
}
