import { formatDate } from './api-client';

/**
 * Single source of truth for every TanStack Query cache key. Hooks and the
 * mutations that invalidate them both reference these so the keys can never
 * drift apart.
 *
 * The week key is `['plans','week', formatDate(weekStart)]` — one cache entry
 * per Monday-keyed week, reproducing the hand-written hook's
 * `weeks[formatDate(weekStart)]` map. Because each week is its own entry,
 * revisiting a week reads instantly from cache while TanStack runs a background
 * refetch (staleTime defaults to 0); switching weeks never blocks render.
 */
export const queryKeys = {
  plans: {
    week: (weekStart: Date) => ['plans', 'week', formatDate(weekStart)] as const,
  },
  meals: ['meals'] as const,
  receipts: ['receipts'] as const,
  familyGroup: ['familyGroup'] as const,
  household: ['household'] as const,
  agent: ['agent'] as const,
  invite: (code: string) => ['invite', code] as const,
  chat: {
    conversations: ['chat', 'conversations'] as const,
    conversation: (id: string) => ['chat', 'conversation', id] as const,
    picture: (id: string) => ['chat', 'picture', id] as const,
  },
  areas: {
    all: ['areas'] as const,
    vehicles: ['areas', 'vehicles'] as const,
    policies: ['areas', 'policies'] as const,
    house: ['areas', 'house'] as const,
    houseItems: ['areas', 'houseItems'] as const,
    bills: ['areas', 'bills'] as const,
    meterReadings: (billId: string) => ['areas', 'bills', billId, 'readings'] as const,
    trips: ['areas', 'trips'] as const,
    logos: ['areas', 'logos'] as const,
    todos: ['areas', 'todos'] as const,
    members: ['areas', 'members'] as const,
    custom: ['areas', 'custom'] as const,
    customArea: (key: string) => ['areas', 'custom', key] as const,
    upcoming: ['areas', 'upcoming'] as const,
    upcomingFor: (days: number) => ['areas', 'upcoming', days] as const,
    calendarWeek: ['areas', 'calendarWeek'] as const,
  },
  discovery: ['discovery'] as const,
  questions: ['questions'] as const,
  webJobs: ['web-jobs'] as const,
  webJobPlan: (todoId: string) => ['web-job-plan', todoId] as const,
  brief: ['brief'] as const,
  followUps: ['followUps'] as const,
  preferences: ['preferences'] as const,
  facts: ['facts'] as const,
  mail: {
    connection: ['mail', 'connection'] as const,
    access: ['mail', 'access'] as const,
    watch: ['mail', 'watch'] as const,
    triages: ['mail', 'triages'] as const,
  },
  calendar: {
    authorized: ['calendar', 'authorized'] as const,
    list: ['calendar', 'list'] as const,
    management: ['calendar', 'management'] as const,
    proposals: ['calendar', 'proposals'] as const,
    comingUp: ['calendar', 'comingUp'] as const,
    events: (weekStart: Date) => ['calendar', 'events', formatDate(weekStart)] as const,
  },
} as const;
