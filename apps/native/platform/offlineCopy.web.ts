import type { QueryClient } from '@tanstack/react-query';

/** The web app always has a connection, so it keeps no copy (see offlineCopy.ts). */
export function keepHelpOnPhone(_queryClient: QueryClient): void {}

export function forgetHelpOnPhone(): void {}
