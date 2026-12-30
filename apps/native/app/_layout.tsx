import { useEffect, useRef, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  AuthProvider,
  MealsApiProvider,
  createQueryClient,
  useAuth,
  useHouseholdStatus,
} from '@meals_client/core';
import * as SplashScreen from 'expo-splash-screen';
import { ShareIntentProvider } from 'expo-share-intent';

import { apiClientConfig, authAdapters } from '../platform/nativePlatform';
import { forgetHelpOnPhone, keepHelpOnPhone } from '../platform/offlineCopy';
import { onReauthRequired } from '../platform/reauth';
import { forgetAllSites } from '../platform/siteVault';
import { SideNav } from '../components/hestia/SideNav';
import { OverlayHost } from '../components/ui/Overlay';
import { useIsWide } from '../components/ui/useIsWide';

// The Hestia typefaces (theme/hestia.ts). Each import name is also the React
// Native font-family string that styles use, for example 'Figtree_700Bold'.
import { useFonts } from '@expo-google-fonts/figtree/useFonts';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Marcellus_400Regular } from '@expo-google-fonts/marcellus/400Regular';

// One QueryClient for the app lifetime. Its defaults (staleTime 0, retry false,
// no refetch-on-focus) live in core's createQueryClient so web and native share
// identical server-state behaviour. Created at module scope, not per-render, so
// the cache survives re-renders.
const queryClient = createQueryClient();
// The breakdown and house help screens work with no signal: the phone keeps a copy of what they show.
keepHelpOnPhone(queryClient);

// Hold the splash screen until the fonts are ready, so no screen flashes in the
// system font before it changes to Figtree.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Every weight in hestiaFonts is loaded here, so no style falls back to the system font.
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Marcellus_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Keep the splash screen up while fonts load. A font *error* still releases
  // the gate (above) and renders with the system fallback rather than hanging.
  if (!fontsLoaded && !fontError) {
    return null;
  }

  // Provider order mirrors apps/web/src/main.tsx: QueryClient, then the api-client
  // seam (native bearer config), then AuthProvider (native adapters), then the
  // navigator. AuthGate sits inside AuthProvider so it can read the auth state.
  // ShareIntentProvider is outermost so the share-target route can read the
  // shared content on both cold start and warm share. resetOnBackground is off:
  // a share must survive the app briefly backgrounding while the ingest POST is
  // in flight — the share screen resets the intent itself after a successful send
  // (see app/share.tsx).
  return (
    <ShareIntentProvider options={{ resetOnBackground: false }}>
      <QueryClientProvider client={queryClient}>
        <MealsApiProvider config={apiClientConfig}>
          <AuthProvider adapters={authAdapters}>
            <StatusBar style="dark" />
            <View style={styles.app}>
              <AuthGate />
            </View>
          </AuthProvider>
        </MealsApiProvider>
      </QueryClientProvider>
    </ShareIntentProvider>
  );
}

/**
 * RequireAuth-equivalent for expo-router.
 *
 * Core's AuthProvider owns the user/loading state (bootstrap via whoAmI on mount).
 * This gate routes on that state: unauthenticated users to /login, a member with no household to /invitation,
 * a new member to /welcome, and everyone else away from /login into the tabs. It also subscribes to the re-auth surface
 * so a refresh-token failure (raised from the non-React axios interceptor) sends
 * the user back to /login with a clear reason rather than failing silently.
 *
 * Core keeps its user after a refresh failure. So the gate remembers whose session
 * ended and treats that user as signed out until a sign-in sets a new user. Without
 * this, the gate sent the stale user from /login back into the tabs, whose first
 * request failed again: a loop.
 *
 * While loading we render the Stack but suppress navigation, so nothing flashes
 * before whoAmI resolves.
 */
function AuthGate() {
  const { user: authUser, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const wide = useIsWide();

  const [expiredUser, setExpiredUser] = useState<typeof authUser>(null);
  const user = authUser === expiredUser ? null : authUser;
  const latestAuthUser = useRef(authUser);
  latestAuthUser.current = authUser;

  // A refresh failure can happen at any time (background request). The member is then signed out, and the effect below
  // goes to the login screen. An invite stays open: a visitor with no session gets this failure too.
  useEffect(() => onReauthRequired(() => setExpiredUser(latestAuthUser.current)), []);

  // What one member loaded is not for the next one who signs in on this device.
  const hadUser = useRef(false);
  useEffect(() => {
    if (hadUser.current && !authUser) {
      queryClient.clear();
      forgetHelpOnPhone();
      void forgetAllSites();
    }
    hadUser.current = !!authUser;
  }, [authUser]);

  const household = useHouseholdStatus(!!user);
  const welcomed = useRef(false);
  const screen = segments[0] as string | undefined;

  useEffect(() => {
    if (loading) return;
    if (!user) {
      welcomed.current = false;
      // An invite opens with no sign-in, and has its own.
      if (screen !== 'login' && screen !== 'join') router.replace('/login');
      return;
    }
    // Invites and the Outlook return finish their own task first. A failed status holds nobody back.
    if (household.isLoading || screen === 'join' || screen === 'outlook') return;
    if (household.data?.joined === false) {
      if (screen !== 'invitation') router.replace('/invitation');
    } else if (household.data?.needsWelcome && !welcomed.current) {
      // Once for each start: the member can leave the steps, for example to open an area.
      welcomed.current = true;
      if (screen !== 'welcome') router.replace('/welcome');
    } else if (screen === 'login' || screen === 'invitation') {
      router.replace('/');
    }
  }, [user, loading, household.isLoading, household.data, screen, router]);

  // These are single tasks: they show no navigation.
  const showSideNav =
    wide && !!user && !['login', 'share', 'join', 'outlook', 'invitation', 'welcome', 'agent'].includes(screen ?? '');

  return (
    <View style={styles.shell}>
      {showSideNav ? <SideNav /> : null}
      <View style={styles.main}>
        <OverlayHost><Screens /></OverlayHost>
      </View>
    </View>
  );
}

function Screens() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="meals" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="cars" />
      <Stack.Screen name="insurance" />
      <Stack.Screen name="house" />
      <Stack.Screen name="bills" />
      <Stack.Screen name="todos" />
      <Stack.Screen name="questions" />
      <Stack.Screen name="follow-ups" />
      <Stack.Screen name="preferences" />
      <Stack.Screen name="household" />
      <Stack.Screen name="areas/[key]" />
      <Stack.Screen name="share" options={{ presentation: 'modal' }} />
      <Stack.Screen name="join/[code]" />
      <Stack.Screen name="invitation" />
      <Stack.Screen name="welcome" />
      <Stack.Screen name="outlook" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  shell: { flex: 1, flexDirection: 'row' },
  main: { flex: 1 },
});
