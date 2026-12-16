import { Slot, usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AreaHeader } from '../../components/hestia/AreaScreen';
import { HText } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

const SECTIONS = [
  { href: '/meals', label: 'Plan' },
  { href: '/meals/shop', label: 'Shop' },
  { href: '/meals/library', label: 'Library' },
] as const;

/**
 * The Meals area: the area header with the Plan, Shop and Library sections, as in
 * the "Meals area" mockup. The header owns the top safe area, so the screens below start under it.
 */
export default function MealsLayout() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={styles.screen}>
      <AreaHeader areaKey="meals" title="Meals">
        <View accessibilityRole="tablist" style={styles.sections}>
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
      </AreaHeader>
      <View style={styles.body}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  sections: {
    flexDirection: 'row',
    padding: 3,
    marginTop: 4,
    backgroundColor: hestia.colors.chip,
    borderRadius: hestia.radius.field,
  },
  section: { flex: 1, height: 40, borderRadius: hestia.radius.control, alignItems: 'center', justifyContent: 'center' },
  sectionActive: { backgroundColor: hestia.colors.surface },
  sectionLabel: { fontFamily: hestia.fonts.medium, fontSize: 14, color: hestia.colors.muted },
  sectionLabelActive: { fontFamily: hestia.fonts.bold, color: hestia.colors.ink },
  body: { flex: 1 },
});
