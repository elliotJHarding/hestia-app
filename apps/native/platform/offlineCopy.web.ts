import type { QueryClient } from '@tanstack/react-query';

/** The web app always has a connection, so it keeps no copy of the cars (see offlineCopy.ts). */
export function keepCarsOnPhone(_queryClient: QueryClient): void {}
