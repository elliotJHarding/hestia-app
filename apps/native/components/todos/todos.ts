import type { Bill, InsurancePolicy, Todo } from '@meals_client/core';
import { daysUntil, longDate, shortDate } from '../hestia/dates';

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

/** The open todos about one trip. */
export const todosOfTrip = (todos: Todo[] | undefined, tripId: string) =>
  (todos ?? []).filter(isOpen).filter((todo) => todo.tripId === tripId);

/** A PAYMENT todo is done when it is paid. */
export const doneLabel = (todo: Todo) => (todo.kind === 'PAYMENT' ? 'Paid' : 'Done');

/** A todo is new for this many days: it comes first, so that nobody misses it. */
const NEW_DAYS = 3;

/** A due date this near has colour, and no other date has: so the list stays calm. */
const COLOURED_DAYS = 7;

/** The full list puts the todos this near apart from the rest. */
const SOON_DAYS = 21;

/** A todo with no date sorts as if its date were this far away: after what is near, before what is far or long past. */
const NO_DATE_DAYS = 60;

/** Home shows this many todos, and at most this many of them because they are new: a todo due tomorrow must show too. */
const HOME_TODOS = 5;
const HOME_NEW_TODOS = 3;

export const isNew = (todo: Todo) => isOpen(todo) && daysUntil(todo.createdOn) > -NEW_DAYS;

const daysAway = (todo: Todo) => (todo.dueOn ? Math.abs(daysUntil(todo.dueOn)) : NO_DATE_DAYS);

/** The nearest date to today first, so that a date long past does not stay on top. Overdue wins a tie. */
const byNearness = (a: Todo, b: Todo) =>
  daysAway(a) - daysAway(b) || (a.dueOn ?? '').localeCompare(b.dueOn ?? '') || b.createdOn.localeCompare(a.createdOn);

/** What Home shows a member: the todos that are theirs or anyone's, the new ones first. */
export function todosForHome(todos: Todo[], myId: number | undefined): Todo[] {
  const mine = todos.filter(isOpen).filter((todo) => !todo.assignee || todo.assignee.id === myId).sort(byNearness);
  const fresh = mine.filter(isNew).slice(0, HOME_NEW_TODOS);
  const rest = mine.filter((todo) => !fresh.includes(todo)).slice(0, HOME_TODOS - fresh.length);
  return [...fresh, ...rest];
}

/** Every open todo in two parts: what is new or near, and the rest. */
export function todosByNearness(todos: Todo[]): { now: Todo[]; later: Todo[] } {
  const open = todos.filter(isOpen).sort(byNearness);
  const isNow = (todo: Todo) => isNew(todo) || daysAway(todo) <= SOON_DAYS;
  return {
    now: [...open.filter(isNew), ...open.filter((todo) => !isNew(todo) && isNow(todo))],
    later: open.filter((todo) => !isNow(todo)),
  };
}

/** The end of a todo's row, in a word or two: "New · 6 Jan", "Tomorrow", "Since 14 Oct 2025". */
export function whenLabel(todo: Todo): { text: string; tone: 'plain' | 'soon' | 'problem' } | null {
  const days = todo.dueOn ? daysUntil(todo.dueOn) : null;
  if (days !== null && days < 0) return { text: `Since ${shortDate(todo.dueOn!)}`, tone: 'problem' };
  const date = days === null ? null : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : shortDate(todo.dueOn!);
  if (isNew(todo)) return { text: ['New', date].filter(Boolean).join(' · '), tone: 'soon' };
  return date === null ? null : { text: date, tone: days! <= COLOURED_DAYS ? 'soon' : 'plain' };
}

/** The date on the todo's own screen: "By Saturday 9 January", "Overdue since 14 Oct 2025". */
export function dueSentence(todo: Todo): string | null {
  if (!todo.dueOn) return null;
  const days = daysUntil(todo.dueOn);
  if (days < 0) return `Overdue since ${shortDate(todo.dueOn)}`;
  if (days === 0) return 'Due today';
  return days <= 180 ? `By ${longDate(todo.dueOn)}` : `By ${shortDate(todo.dueOn)}`;
}

/** "Done by Sam, 20 Dec" or "No longer needed, 20 Dec". */
export function closedText(todo: Todo): string {
  const on = todo.closedOn ? `, ${shortDate(todo.closedOn)}` : '';
  return todo.closedBecause === 'DONE' ? `Done by ${todo.closedBy ?? 'a member'}${on}` : `No longer needed${on}`;
}
