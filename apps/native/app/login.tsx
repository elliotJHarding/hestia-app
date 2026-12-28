import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlameMark } from '../components/hestia/icons';
import { SignInCard } from '../components/hestia/SignInCard';
import { HText } from '../components/hestia/Text';
import { hestia } from '../theme/hestia';

/** Sign-in. The AuthGate moves on when `user` is set. */
export default function LoginScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.panel}>
          <View style={styles.brand}>
            <FlameMark size={36} />
            <HText accessibilityRole="header" style={styles.wordmark}>Hestia</HText>
            <HText style={styles.tagline}>Your household, looked after.</HText>
          </View>
          <SignInCard />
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
});
