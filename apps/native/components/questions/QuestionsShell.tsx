import type { ReactNode } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { contentColumn, hestia } from '../../theme/hestia';
import { BackIcon } from '../hestia/icons';
import { HText } from '../hestia/Text';

/** A question screen: a way back, a title, and a scrolling column. home is where Back goes after a page reload. */
export function QuestionsShell({ title, home, children }: { title: string; home: Href; children: ReactNode }) {
  const router = useRouter();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable
          accessibilityRole="link"
          onPress={() => (router.canGoBack() ? router.back() : router.replace(home))}
          style={styles.back}
        >
          <BackIcon />
          <HText style={styles.backLabel}>Back</HText>
        </Pressable>
        <HText accessibilityRole="header" style={styles.title}>{title}</HText>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { ...contentColumn, padding: hestia.gutter, paddingTop: 12, gap: hestia.spacing.lg },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, alignSelf: 'flex-start' },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  title: { fontFamily: hestia.fonts.bold, fontSize: 24, lineHeight: 30 },
});
