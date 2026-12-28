/** A page reload always gets the newest web app. */
export function useUpdateChecks() {}

export function useWaitingUpdate(): (() => void) | null {
  return null;
}
