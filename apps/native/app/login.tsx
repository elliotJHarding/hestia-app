import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@meals_client/core';
import { FlameMark } from '../components/hestia/icons';
import { HText } from '../components/hestia/Text';
import { hestia } from '../theme/hestia';
import { credentialProvider } from '../platform/nativePlatform';
import { SignInCancelledError } from '../platform/googleAuth';
import { devSignIn, devSignInAvailable } from '../platform/devSignIn';
import { onReauthRequired } from '../platform/reauth';

// iOS sign-in is disabled: no iOS-type OAuth client is provisioned (AUTH_SPIKE_NOTES.md).
const GOOGLE_SIGN_IN_SUPPORTED = Platform.OS === 'android' || Platform.OS === 'web';

/**
 * Sign-in. Android uses Google: the credential provider does the authCode
 * /auth/login and stores the JWT pair, then refreshUser() syncs the user through
 * whoAmI. Development builds also offer a dev sign-in, for a local server.
 * The AuthGate moves to the tabs when `user` is set.
 */
export default function LoginScreen() {
  const { refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devEmail, setDevEmail] = useState('alex@hestia.local');

  useEffect(() => onReauthRequired(() => setError('Your session expired. Please sign in again.')), []);

  const signIn = async (obtainCredential: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try {
      await obtainCredential();
      await refreshUser();
    } catch (e) {
      if (!(e instanceof SignInCancelledError)) {
        console.warn('Sign-in failed', e);
        setError('Could not sign in. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.panel}>
          <View style={styles.brand}>
            <FlameMark size={36} />
            <HText accessibilityRole="header" style={styles.wordmark}>Hestia</HText>
            <HText style={styles.tagline}>Your household, looked after.</HText>
          </View>

          <View style={styles.card}>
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
                  <HText style={styles.primaryLabel}>Sign in with Google</HText>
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
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: hestia.spacing.xl },
  // One column on every screen size: narrow enough to read as a single task on a desktop.
  panel: { width: '100%', maxWidth: 400, gap: hestia.spacing.xxl },
  brand: { alignItems: 'center', gap: hestia.spacing.sm },
  wordmark: { fontFamily: hestia.fonts.wordmark, fontSize: 44, letterSpacing: 0.9 },
  tagline: { color: hestia.colors.muted },
  card: {
    gap: hestia.spacing.md,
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
