import type { HouseLook } from '@meals_client/core';
import { shortDate } from '../hestia/dates';

/** "Christmas, until 6 Jan", or only the name when the look stays. */
export const lookLine = ({ name, lastDay }: HouseLook): string => (lastDay ? `${name}, until ${shortDate(lastDay)}` : name);
