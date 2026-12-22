import type { ComingUpEvent } from '@meals_client/core';
import { shortDate } from '../hestia/dates';

const WEEK_MS = 7 * 86_400_000;

/** The day to show the event on: today for one that began before. */
export function dayOf(event: ComingUpEvent): Date {
  const start = new Date(event.start);
  const today = new Date();
  return start < today ? today : start;
}

/** What a row adds to the day: "12:30", "Until Tuesday", or nothing for an event of one whole day. */
export function timeText(event: ComingUpEvent): string | null {
  const parts = [
    event.allDay || beganEarlier(event) ? null : clock(event.start),
    lastsOvernight(event) ? `${event.allDay || beganEarlier(event) ? 'Until' : 'until'} ${endDay(event)}` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : null;
}

/** The whole time: "Saturday 16 January, 10:00 to 11:30". */
export function fullTime(event: ComingUpEvent): string {
  const from = longDay(event.start);
  const to = longDay(event.end);
  if (event.allDay) return from === to ? from : `${from} to ${to}`;
  return `${from}, ${clock(event.start)} to ${lastsOvernight(event) ? `${to}, ` : ''}${clock(event.end)}`;
}

const beganEarlier = (event: ComingUpEvent) => isoDay(new Date(event.start)) < isoDay(new Date());
const lastsOvernight = (event: ComingUpEvent) => isoDay(dayOf(event)) < isoDay(new Date(event.end));

function endDay(event: ComingUpEvent): string {
  const end = new Date(event.end);
  const near = end.getTime() - Date.now() < WEEK_MS;
  return near ? end.toLocaleDateString('en-GB', { weekday: 'long' }) : shortDate(isoDay(end));
}

export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function clock(time: string): string {
  return new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function longDay(time: string): string {
  return new Date(time).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
