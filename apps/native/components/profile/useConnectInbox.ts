import { useState } from 'react';
import { useConnectMail, useStartOutlookConsent } from '@meals_client/core';
import { SignInCancelledError } from '../../platform/googleAuth';
import { openConsentPage, outlookReturnTo } from '../../platform/outlookConsent';
import { messageOf } from './messageOf';
import { useGoogleAccess } from './useGoogleAccess';

/** Connects the member's Gmail or Outlook inbox. Outlook finishes in app/outlook.tsx, after Microsoft's page. */
export function useConnectInbox() {
  const askGoogle = useGoogleAccess();
  const connectMail = useConnectMail();
  const startOutlookConsent = useStartOutlookConsent();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connectGmail = async () => {
    setError(null);
    setAsking(true);
    try {
      await connectMail.mutateAsync(await askGoogle('mail'));
    } catch (e) {
      if (!(e instanceof SignInCancelledError)) {
        setError(messageOf(e, 'Could not connect your inbox. Please try again.'));
      }
    } finally {
      setAsking(false);
    }
  };

  const connectOutlook = async () => {
    setError(null);
    try {
      await openConsentPage(await startOutlookConsent.mutateAsync(outlookReturnTo));
    } catch (e) {
      setError(messageOf(e, 'Could not open the Microsoft sign-in. Please try again.'));
    }
  };

  return {
    connectGmail,
    connectOutlook,
    connectingGmail: asking || connectMail.isPending,
    connectingOutlook: startOutlookConsent.isPending,
    error,
  };
}
