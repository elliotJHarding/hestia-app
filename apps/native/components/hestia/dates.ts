/**
 * ISO dates (2026-12-16) as the areas show and edit them, in en-GB.
 * An ISO date has no time zone, so it is read as a local calendar day, never through Date.parse.
 */

/** A date within this many days is due soon, as the MOT in the Cars mockup. */
export const DUE_SOON_DAYS = 30;

const DAY_MS = 86_400_000;

function localDay(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/** A date this near, before or after today, needs no year: in December, "9 Jan" can only be the next one. */
const NEAR_DAYS = 180;

/** "9 Jan" when the date is near, or later this year. Else "1 Aug 2027": so an old "9 Jan 2026" never reads as the next one. */
export function shortDate(iso: string): string {
  const date = localDay(iso);
  const days = daysUntil(iso);
  const laterThisYear = days > 0 && date.getFullYear() === new Date().getFullYear();
  const plain = laterThisYear || Math.abs(days) <= NEAR_DAYS;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(plain ? {} : { year: 'numeric' }) });
}

/** "17 to 21 May", "30 Apr to 3 May", or one day. */
export function dateRange(from: string, to: string | null | undefined): string {
  if (!to || to === from) return shortDate(from);
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${sameMonth ? localDay(from).getDate() : shortDate(from)} to ${shortDate(to)}`;
}

/** "Mon 17 to Fri 21 May": with the days of the week, to plan around. */
export function weekdayRange(from: string, to: string | null | undefined): string {
  const weekday = (iso: string) => localDay(iso).toLocaleDateString('en-GB', { weekday: 'short' });
  if (!to || to === from) return `${weekday(from)} ${shortDate(from)}`;
  const start = from.slice(0, 7) === to.slice(0, 7) ? localDay(from).getDate() : shortDate(from);
  return `${weekday(from)} ${start} to ${weekday(to)} ${shortDate(to)}`;
}

/** "Saturday 9 January", for a date that is near. */
export const longDate = (iso: string): string =>
  localDay(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/** Whole days from today to the date: 0 is today, negative is past. */
export function daysUntil(iso: string): number {
  return Math.round((localDay(iso).getTime() - startOfToday().getTime()) / DAY_MS);
}

/** A date this near has colour, and no other date has: so a list stays calm. */
const COLOURED_DAYS = 7;

/** The date at the end of a row: "Today", "Tomorrow", "9 Jan", "Since 14 Oct 2025". */
export function rowDate(iso: string): { text: string; tone: 'plain' | 'soon' | 'problem' } {
  const days = daysUntil(iso);
  if (days < 0) return { text: `Since ${shortDate(iso)}`, tone: 'problem' };
  const text = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : shortDate(iso);
  return { text, tone: days <= COLOURED_DAYS ? 'soon' : 'plain' };
}

export type DueTone = 'overdue' | 'soon' | 'later';

/** How a due date reads on a card: "9 Jan · in 25 days", "Overdue since 2 Dec", or the date only. */
export function dueDate(iso: string): { text: string; tone: DueTone } {
  const days = daysUntil(iso);
  if (days < 0) return { text: `Overdue since ${shortDate(iso)}`, tone: 'overdue' };
  if (days === 0) return { text: `${shortDate(iso)} · today`, tone: 'soon' };
  if (days <= DUE_SOON_DAYS) return { text: `${shortDate(iso)} · in ${days} day${days === 1 ? '' : 's'}`, tone: 'soon' };
  return { text: shortDate(iso), tone: 'later' };
}

/** The en-GB form a member types: 09/01/2027. */
export function toFormDate(iso: string | null): string {
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Reads a typed date (09/01/2027, 9/1/2027 or 2027-01-09) as an ISO date.
 * Returns null for an empty field and undefined for text that is not a real date.
 */
export function fromFormDate(text: string): string | null | undefined {
  const value = text.trim();
  if (!value) return null;
  const gb = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const [year, month, day] = gb ? [gb[3], gb[2], gb[1]].map(Number) : iso ? [iso[1], iso[2], iso[3]].map(Number) : [];
  if (year === undefined) return undefined;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return undefined;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** "16 Dec", for the line that names the last change. */
export function changeDate(instant: string): string {
  return new Date(instant).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
