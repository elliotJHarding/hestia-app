import { useCallback, useMemo, type ComponentType } from 'react';
import type { Href } from 'expo-router';
import { useCustomAreas, type CustomAreaSummary } from '@meals_client/core';
import { AreaIcon, BillsIcon, CalendarIcon, CarsIcon, HolidaysIcon, HouseIcon, InsuranceIcon, MealsIcon } from './icons';

/**
 * An area of the household: a dashboard of its data, plus the member's chats about it.
 * The key is what the server stores as a chat's area.
 */
export interface Area {
  key: string;
  name: string;
  Icon: ComponentType<{ size?: number }>;
  href: Href;
  /** One line under the name on Home. */
  hint: string;
}

/** The first-class areas: each has curated data and its own screen. */
export const FIRST_CLASS_AREAS: readonly Area[] = [
  { key: 'calendar', name: 'Coming up', Icon: CalendarIcon, href: '/calendar', hint: 'What to know and sort out' },
  { key: 'meals', name: 'Meals', Icon: MealsIcon, href: '/meals', hint: 'Week plan and shop' },
  { key: 'house', name: 'House', Icon: HouseIcon, href: '/house', hint: 'Safety checks and warranties' },
  { key: 'bills', name: 'Bills', Icon: BillsIcon, href: '/bills', hint: 'What goes out each month' },
  { key: 'cars', name: 'Cars', Icon: CarsIcon, href: '/cars', hint: 'MOT, service and tax' },
  { key: 'insurance', name: 'Insurance', Icon: InsuranceIcon, href: '/insurance', hint: 'Policies and renewals' },
  { key: 'holidays', name: 'Holidays', Icon: HolidaysIcon, href: '/holidays', hint: 'Trips and what to book' },
];

function customArea({ key, name, icon }: CustomAreaSummary): Area {
  return {
    key,
    name,
    Icon: ({ size }) => <AreaIcon name={icon} size={size} />,
    href: { pathname: '/areas/[key]', params: { key } },
    hint: 'Made by Hestia',
  };
}

/** Every area: the first-class areas, then the areas the agent made, by name. */
export function useAreas(): readonly Area[] {
  const { data: custom } = useCustomAreas();
  return useMemo(() => [...FIRST_CLASS_AREAS, ...(custom ?? []).map(customArea)], [custom]);
}

/** The display name of an area key, agent-made areas included. */
export function useAreaName(): (key: string | null) => string {
  const areas = useAreas();
  return useCallback(
    (key) => (key ? (areas.find((area) => area.key === key)?.name ?? key) : 'No area'),
    [areas],
  );
}
