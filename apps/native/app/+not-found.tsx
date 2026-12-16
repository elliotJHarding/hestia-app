import { StyleSheet, View } from 'react-native';
import { Link, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HText } from '../components/hestia/Text';
import { hestia } from '../theme/hestia';

// Catch-all for unmatched routes (for example a stale deep link). Gives the user a way back Home.
export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <SafeAreaView style={styles.screen}>
        <View style={styles.content}>
          <HText style={styles.title}>This page does not exist.</HText>
          <Link href="/" style={styles.link}>
            Go Home
          </Link>
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: hestia.spacing.xxl },
  title: { fontFamily: hestia.fonts.bold, fontSize: 20, textAlign: 'center' },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 15, color: hestia.colors.emberDeep, marginTop: hestia.spacing.xl },
});
