import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth, useConnectOutlook, useHouseholdStatus } from '@meals_client/core';
import { messageOf } from '../components/profile/messageOf';
import { AppText, Button, LoadingState, Screen } from '../components/ui';
import { hestia } from '../theme/hestia';

/**
 * Where the browser comes back to after Microsoft's consent page. It sends the code to the server as the signed-in
 * member, because the server connects the inbox only for the member who started. See DEEPLINKS.md.
 */
export default function OutlookScreen() {
  const { code, state, error } = useLocalSearchParams<{ code?: string; state?: string; error?: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const connectOutlook = useConnectOutlook();
  const household = useHouseholdStatus(!!user);
  const back = household.data?.needsWelcome ? '/welcome' : '/household/inbox';
  const [failure, setFailure] = useState<string | null>(null);

  // A code works once, and React can run an effect twice.
  const sent = useRef(false);

  useEffect(() => {
    if (loading || !user || household.isLoading || sent.current) return;
    sent.current = true;
    if (error === 'access_denied') {
      router.replace(back);
      return;
    }
    if (!code || !state) {
      setFailure('Microsoft gave no access. Please try again.');
      return;
    }
    connectOutlook
      .mutateAsync({ code, state })
      .then(() => router.replace(back))
      .catch((e) => setFailure(messageOf(e, 'Could not connect your inbox. Please try again.')));
  }, [loading, user, household.isLoading, back, code, state, error, connectOutlook, router]);

  return (
    <Screen>
      <View style={styles.centred}>
        <AppText variant="heading">{failure ? 'Outlook is not connected' : 'Connecting Outlook…'}</AppText>
        {failure ? (
          <>
            <AppText variant="caption" style={styles.message}>{failure}</AppText>
            <Button label="Go back" variant="secondary" onPress={() => router.replace(back)} />
          </>
        ) : (
          <LoadingState />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centred: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: hestia.spacing.lg,
    paddingHorizontal: hestia.spacing.xxl,
  },
  message: { textAlign: 'center' },
});
