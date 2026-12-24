import type { OutlookReturnTo } from '@meals_client/core';

/** The server sends the browser back to /outlook on this site. */
export const outlookReturnTo: OutlookReturnTo = 'WEB';

/** Goes to Microsoft's consent page in this tab. The browser then comes back to app/outlook.tsx. */
export async function openConsentPage(url: string): Promise<void> {
  window.location.assign(url);
}
