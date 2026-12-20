import type { Bill, InsurancePolicy, Todo } from '@meals_client/core';
import { pounds } from '../cars/carStatus';
import { daysUntil, shortDate } from '../hestia/dates';

/** The household's todos: one list. Home shows all of it, and each area shows the todos about its items. */

export const isOpen = (todo: Todo) => todo.closedOn === null;

/** The open todos about a car: those linked to it, and those linked to its policies. */
export function todosOfCar(todos: Todo[] | undefined, vehicleId: string, policies: InsurancePolicy[] | undefined) {
  const policyIds = new Set((policies ?? []).filter((policy) => policy.vehicleId === vehicleId).map((policy) => policy.id));
  return (todos ?? []).filter(isOpen).filter((todo) => todo.vehicleId === vehicleId || (todo.policyId && policyIds.has(todo.policyId)));
}

/** The open todos about policies: one policy, or with no id, every policy. */
export function todosOfPolicies(todos: Todo[] | undefined, policyId?: string) {
  return (todos ?? []).filter(isOpen).filter((todo) => (policyId ? todo.policyId === policyId : todo.policyId !== null));
}

/** The bills that are about the home itself: House shows their todos too, like a new mortgage deal. */
const HOME_BILLS: readonly Bill['kind'][] = ['MORTGAGE', 'RENT'];

/** The open todos about the house: those about a house item, and those about the mortgage or the rent. */
export function todosOfHouse(todos: Todo[] | undefined, bills: Bill[] | undefined) {
  const homeBillIds = new Set((bills ?? []).filter((bill) => HOME_BILLS.includes(bill.kind)).map((bill) => bill.id));
  return (todos ?? []).filter(isOpen).filter((todo) => Boolean(todo.houseItemId) || Boolean(todo.billId && homeBillIds.has(todo.billId)));
}

/** The open todos about bills: one bill, or with no id, every bill. */
export function todosOfBills(todos: Todo[] | undefined, billId?: string) {
  return (todos ?? []).filter(isOpen).filter((todo) => (billId ? todo.billId === billId : Boolean(todo.billId)));
}

/** A PAYMENT todo is done when it is paid. */
export const doneLabel = (todo: Todo) => (todo.kind === 'PAYMENT' ? 'Paid' : 'Done');

/** "Overdue since 14 Oct 2025", "By 8 Jan · in 19 days", or nothing when the todo has no date. */
export function whenText(todo: Todo): string | null {
  if (!todo.dueOn) return null;
  const days = daysUntil(todo.dueOn);
  if (days < 0) return `Overdue since ${shortDate(todo.dueOn)}`;
  if (days === 0) return 'Due today';
  return `By ${shortDate(todo.dueOn)} · in ${days} day${days === 1 ? '' : 's'}`;
}

/** A due date this near is "soon", as the server's status rule (Statuses.SOON_DAYS). */
const SOON_DAYS = 30;

/** The colour of a todo's date: problem when overdue, soon when near, else none. */
export function whenTone(todo: Todo): 'problem' | 'soon' | null {
  if (!todo.dueOn) return null;
  const days = daysUntil(todo.dueOn);
  return days < 0 ? 'problem' : days <= SOON_DAYS ? 'soon' : null;
}

/** The rest of a todo's detail line, after its date: how much, and what it is about. */
export function aboutText(todo: Todo, about?: string | null): string | null {
  const parts = [todo.amount !== null ? pounds(todo.amount) : null, about ?? null].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

/** Overdue first, then by due date, then the todos with no date. */
export function byUrgency(a: Todo, b: Todo): number {
  if (a.dueOn && b.dueOn) return a.dueOn.localeCompare(b.dueOn);
  return a.dueOn ? -1 : b.dueOn ? 1 : a.createdOn.localeCompare(b.createdOn);
}
