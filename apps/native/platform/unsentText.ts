import { useEffect } from 'react';

let fieldsWithText = 0;

/** Counts a field while it holds text, so that the app does not restart by itself and lose the member's words. */
export function useGuardUnsentText(holdsText: boolean) {
  useEffect(() => {
    if (!holdsText) return;
    fieldsWithText += 1;
    return () => {
      fieldsWithText -= 1;
    };
  }, [holdsText]);
}

/** Also true for a field on a screen that is out of view, for example a chat behind Home. */
export const hasUnsentText = () => fieldsWithText > 0;
