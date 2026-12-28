import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';

/**
 * Over-the-air updates. The app looks for one at each start, and uses it from the next start. A phone can keep the app
 * open for days, so this also looks each time the member comes back to it.
 */
export function useUpdateChecks() {
  useEffect(() => {
    if (!Updates.isEnabled) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void fetchUpdate();
    });
    return () => subscription.remove();
  }, []);
}

async function fetchUpdate() {
  try {
    const { isAvailable } = await Updates.checkForUpdateAsync();
    if (isAvailable) await Updates.fetchUpdateAsync();
  } catch {
    // With no signal, the next check finds it.
  }
}

/** Restarts the app into the update that waits on this phone, or null when there is none. */
export function useWaitingUpdate(): (() => void) | null {
  const { isUpdatePending } = Updates.useUpdates();
  return isUpdatePending ? () => void Updates.reloadAsync() : null;
}
