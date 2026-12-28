import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useAuth } from '@meals_client/core';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';
import { credentialProvider } from '../../platform/nativePlatform';
import { SignInCancelledError } from '../../platform/googleAuth';
import { devSignIn, devSignInAvailable } from '../../platform/devSignIn';
import { onReauthRequired } from '../../platform/reauth';

// iOS sign-in is disabled: no iOS-type OAuth client is provisioned (AUTH_SPIKE_NOTES.md).
const GOOGLE_SIGN_IN_SUPPORTED = Platform.OS === 'android' || Platform.OS === 'web';

/**
 * The sign-in, for the login screen and an invite. Google says who the member is, and nothing more. Development builds
 * also offer a dev sign-in, for a local server. `user` is set when it finishes. bare leaves out the card.
 */
export function SignInCard({ bare = false }: { bare?: boolean }) {
  const { refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devEmail, setDevEmail] = useState('alex@hestia.local');

  useEffect(() => onReauthRequired(() => setError('You’ve been signed out. Please sign in again.')), []);

  const signIn = async (obtainCredential: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try {
      await obtainCredential();
      await refreshUser();
    } catch (e) {
      if (!(e instanceof SignInCancelledError)) {
        console.warn('Sign-in failed', e);
        setError('That didn’t work. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.content, !bare && styles.card]}>
      {error && <HText accessibilityLiveRegion="polite" style={styles.error}>{error}</HText>}

      {GOOGLE_SIGN_IN_SUPPORTED && (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => signIn(() => credentialProvider!.obtainCredential())}
          style={({ pressed }) => [styles.primary, (pressed || busy) && styles.dimmed]}
        >
          {busy ? (
            <ActivityIndicator color={hestia.colors.surface} />
          ) : (
            <HText style={styles.primaryLabel}>Continue with Google</HText>
          )}
        </Pressable>
      )}

      {devSignInAvailable && (
        <View style={styles.dev}>
          <HText style={styles.devLabel}>Development sign-in (local server only)</HText>
          <TextInput
            accessibilityLabel="Dev sign-in email"
            value={devEmail}
            onChangeText={setDevEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.devInput}
          />
          <Pressable
            accessibilityRole="button"
            disabled={busy || !devEmail.includes('@')}
            onPress={() => signIn(() => devSignIn(devEmail.trim()))}
            style={({ pressed }) => [styles.secondary, (pressed || busy) && styles.dimmed]}
          >
            <HText style={styles.secondaryLabel}>Sign in as this member</HText>
          </Pressable>
        </View>
      )}

      {!GOOGLE_SIGN_IN_SUPPORTED && !devSignInAvailable && (
        <HText style={styles.note}>Sign-in on this platform is not available yet.</HText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: hestia.spacing.md },
  card: {
    padding: hestia.spacing.xl,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  error: { fontSize: 14, color: hestia.colors.emberInk, textAlign: 'center' },
  primary: {
    height: 48,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: { fontFamily: hestia.fonts.bold, color: hestia.colors.surface },
  dev: {
    gap: 8,
    padding: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: hestia.colors.dashed,
    borderRadius: hestia.radius.card,
  },
  devLabel: { fontSize: 13, color: hestia.colors.muted },
  devInput: {
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.surface,
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
  },
  secondary: {
    height: 44,
    borderRadius: hestia.radius.field,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.inkSoft },
  note: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted, textAlign: 'center' },
  dimmed: { opacity: 0.6 },
});
