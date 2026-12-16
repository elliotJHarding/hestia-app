import type { ComponentType } from 'react';
import { CalendarIcon, CarsIcon, InsuranceIcon, MealsIcon, SchoolIcon } from './icons';

/**
 * The built-in areas. The key is what the server stores as a chat's area.
 * Only Meals has its own screen so far; the other areas open a chat in that area.
 */
export interface Area {
  key: string;
  name: string;
  Icon: ComponentType<{ size?: number }>;
  /** A route for the area's own screen, if it has one. */
  href?: '/meals';
}

export const AREAS: readonly Area[] = [
  { key: 'calendar', name: 'Calendar', Icon: CalendarIcon },
  { key: 'meals', name: 'Meals', Icon: MealsIcon, href: '/meals' },
  { key: 'cars', name: 'Cars', Icon: CarsIcon },
  { key: 'insurance', name: 'Insurance', Icon: InsuranceIcon },
  { key: 'school', name: 'School', Icon: SchoolIcon },
];

export function areaName(key: string | null): string {
  if (!key) return 'No area';
  return AREAS.find((area) => area.key === key)?.name ?? key;
}
