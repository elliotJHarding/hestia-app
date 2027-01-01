import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { queryKeys } from '@meals_client/core';

/**
 * The phone's copy of the cars, the insurance policies, the house and the trips, so that the breakdown screen, the
 * house's "Something wrong?" screen and a booking reference abroad work with no signal.
 *
 * Each time one of them loads, the phone writes it to a file. When the app starts, it puts the copy
 * into the query cache as old data: a screen shows it at once, and refetches it when it can.
 * The app has no query persistence and no AsyncStorage, so the copy is a JSON file per list.
 */
const KEPT: { key: QueryKey; fileName: string }[] = [
  { key: queryKeys.areas.vehicles, fileName: 'hestia-cars.json' },
  { key: queryKeys.areas.policies, fileName: 'hestia-insurance-policies.json' },
  { key: queryKeys.areas.house, fileName: 'hestia-house.json' },
  { key: queryKeys.areas.trips, fileName: 'hestia-trips.json' },
];

export function keepHelpOnPhone(queryClient: QueryClient): void {
  for (const kept of KEPT) {
    void restore(queryClient, kept.key, new File(Paths.document, kept.fileName));
  }
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    const kept = KEPT.find(({ key }) => sameKey(key, event.query.queryKey));
    if (kept) save(new File(Paths.document, kept.fileName), event.query.state.data);
  });
}

/** Deletes the copies, when the member signs out. */
export function forgetHelpOnPhone(): void {
  for (const { fileName } of KEPT) {
    try {
      const file = new File(Paths.document, fileName);
      if (file.exists) file.delete();
    } catch (error) {
      console.warn('Could not delete a copy kept on the phone', error);
    }
  }
}

async function restore(queryClient: QueryClient, key: QueryKey, file: File): Promise<void> {
  try {
    if (!file.exists) return;
    const copy: unknown = JSON.parse(await file.text());
    // A list that loaded while the file was read is newer than the copy. updatedAt 0 marks the
    // copy as old, so a screen still fetches the list when it opens.
    if (queryClient.getQueryData(key) === undefined) queryClient.setQueryData(key, copy, { updatedAt: 0 });
  } catch (error) {
    console.warn('Could not read a copy kept on the phone', error);
  }
}

function save(file: File, data: unknown): void {
  try {
    if (!file.exists) file.create();
    file.write(JSON.stringify(data));
  } catch (error) {
    console.warn('Could not keep a copy on the phone', error);
  }
}

const sameKey = (a: QueryKey, b: QueryKey) => JSON.stringify(a) === JSON.stringify(b);
