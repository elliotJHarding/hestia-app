import { useEffect, useRef } from 'react';
import { usePathname } from 'expo-router';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';
import { hasUnsentText } from './unsentText';

const LONG_ABSENCE_MS = 10 * 60 * 1000;
/** A tapped notification or a share brings the member back too. This gives it time to open its own screen. */
const SETTLE_MS = 1000;

/**
 * Over-the-air updates. The app looks for one at each start, and uses it from the next start. A phone can keep the app
 * open for days, so this also looks each time the member comes back to it, and restarts into one that already waits.
 */
export function useUpdateChecks() {
  useFetchOnReturn();
  useRestartOnReturn();
}

function useFetchOnReturn() {
  useEffect(() => {
    if (!Updates.isEnabled) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void fetchUpdate();
    });
    return () => subscription.remove();
  }, []);
}

/**
 * Restarts into a waiting update when the member comes back after a long absence. Only from Home, where a restart also
 * ends, and never over unsent text: so the member loses neither their place nor their words.
 */
function useRestartOnReturn() {
  const restart = useWaitingUpdate();
  const onHome = usePathname() === '/';
  const latest = useRef({ restart, onHome });
  latest.current = { restart, onHome };

  useEffect(() => {
    let leftAt: number | null = null;
    let settling: ReturnType<typeof setTimeout> | undefined;

    const subscription = AppState.addEventListener('change', (state) => {
      clearTimeout(settling);
      if (state === 'background') leftAt = Date.now();
      if (state !== 'active' || leftAt === null) return;

      const wasAwayLong = Date.now() - leftAt >= LONG_ABSENCE_MS;
      leftAt = null;
      // An update that this return downloads waits for the next one: a restart must not interrupt the member later.
      const restartNow = latest.current.restart;
      if (!wasAwayLong || !restartNow) return;
      settling = setTimeout(() => {
        if (latest.current.onHome && !hasUnsentText()) restartNow();
      }, SETTLE_MS);
    });
    return () => {
      clearTimeout(settling);
      subscription.remove();
    };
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
