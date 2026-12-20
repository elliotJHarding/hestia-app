import { useRouter } from 'expo-router';
import { useInsurancePolicies, useVehicles, type Todo } from '@meals_client/core';

/**
 * For a list of todos from all areas: the name of what each todo is about, and the screen that opens it.
 * A todo about a car opens the car; a todo about a policy opens the policy.
 */
export function useTodoLinks() {
  const router = useRouter();
  const { data: vehicles } = useVehicles();
  const { data: policies } = useInsurancePolicies();
  const aboutOf = (todo: Todo): string | null =>
    vehicles?.find((vehicle) => vehicle.id === todo.vehicleId)?.name ??
    policies?.find((policy) => policy.id === todo.policyId)?.name ??
    null;
  const openOf = (todo: Todo): (() => void) | undefined => {
    if (todo.vehicleId) return () => router.push({ pathname: '/cars/[id]', params: { id: todo.vehicleId! } });
    if (todo.policyId) return () => router.push({ pathname: '/insurance/[id]', params: { id: todo.policyId! } });
    return undefined;
  };
  return { aboutOf, openOf };
}
