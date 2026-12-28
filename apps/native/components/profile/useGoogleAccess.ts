import { useCalendarAuthorized, useCalendarManagement, useMailConnection, useReceipts } from '@meals_client/core';
import { requestAuthCode, type GoogleAccess } from '../../platform/googleAuth';

/**
 * Asks Google for one more access. A new Google grant replaces the old one, so this names again everything that the
 * member uses now. Receipts count when Meals has some: only then does the household need that access.
 */
export function useGoogleAccess() {
  const seesCalendar = useCalendarAuthorized().data === true;
  const managesCalendar = useCalendarManagement().data?.managed === true;
  const readsGmail = useMailConnection().data?.provider === 'GMAIL';
  const readsReceipts = (useReceipts().data ?? []).length > 0;

  return (added: GoogleAccess) => {
    const access = new Set<GoogleAccess>([added]);
    if (seesCalendar) access.add('calendarRead');
    if (managesCalendar) access.add('calendar');
    if (readsGmail) access.add('mail');
    if (readsReceipts) access.add('receipts');
    return requestAuthCode([...access]);
  };
}
