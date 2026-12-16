import { Slot, usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackIcon } from '../../components/hestia/icons';
import { HText } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

const SECTIONS = [
  { href: '/meals', label: 'Week' },
  { href: '/meals/library', label: 'Library' },
  { href: '/meals/shop', label: 'Shop' },
] as const;

/**
 * The Meals area: the Grub planner screens under a Hestia header.
 * The header owns the top safe area, so the screens below start under it.
 */
export default function MealsLayout() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.header}>
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/')} style={styles.back}>
          <BackIcon />
          <HText style={styles.backLabel}>Home</HText>
        </Pressable>
        <HText accessibilityRole="header" style={styles.title}>Meals</HText>
        <View style={styles.sections}>
          {SECTIONS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Pressable
                key={href}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => router.replace(href)}
                style={[styles.section, active && styles.sectionActive]}
              >
                <HText style={[styles.sectionLabel, active && styles.sectionLabelActive]}>{label}</HText>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
      <View style={styles.body}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  header: {
    paddingHorizontal: hestia.gutter,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: hestia.colors.rule,
    gap: 4,
  },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 12, minHeight: 32 },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  title: { fontFamily: hestia.fonts.bold, fontSize: 20 },
  sections: { flexDirection: 'row', gap: 8, marginTop: 8 },
  section: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    justifyContent: 'center',
  },
  sectionActive: { backgroundColor: hestia.colors.ink, borderColor: hestia.colors.ink },
  sectionLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 13, color: hestia.colors.inkSoft },
  sectionLabelActive: { color: hestia.colors.paper },
  body: { flex: 1 },
});
