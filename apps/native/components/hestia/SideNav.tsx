import type { ReactNode } from 'react';
import { usePathname, useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, type PressableStateCallbackType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAreas } from './areas';
import { ChatIcon, FlameMark, HomeTabIcon, HouseholdIcon } from './icons';
import { HText, SectionLabel } from './Text';
import { hestia } from '../../theme/hestia';

const SHELL_ITEMS = [
  { label: 'Home', href: '/', Icon: HomeTabIcon },
  { label: 'Chat', href: '/chat', Icon: ChatIcon },
  { label: 'Household', href: '/household', Icon: HouseholdIcon },
] as const;

/**
 * The navigation on a wide window, in place of the tab bar: Home, Chat and Household, then every area.
 * It stays beside every screen, so an area is one click from any other.
 */
export function SideNav() {
  const pathname = usePathname();
  const areas = useAreas();
  const isAt = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <SafeAreaView edges={['top', 'left', 'bottom']} style={styles.nav}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brand}>
          <FlameMark size={20} />
          <HText accessibilityRole="header" style={styles.wordmark}>Hestia</HText>
        </View>
        {SHELL_ITEMS.map(({ label, href, Icon }) => (
          <NavItem key={href} label={label} href={href} active={isAt(href)} icon={<Icon size={20} />} />
        ))}
        <View style={styles.areasLabel}>
          <SectionLabel>Areas</SectionLabel>
        </View>
        {areas.map((area) => {
          const path = typeof area.href === 'string' ? area.href : `/areas/${area.key}`;
          return <NavItem key={area.key} label={area.name} href={area.href} active={isAt(path)} icon={<area.Icon size={20} />} />;
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

/** React Native Web adds `hovered` to the Pressable state. The React Native type does not declare it. */
type WebPressableState = PressableStateCallbackType & { hovered?: boolean };

function NavItem({ label, href, active, icon }: { label: string; href: Href; active: boolean; icon: ReactNode }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      onPress={() => router.navigate(href)}
      style={({ pressed, hovered }: WebPressableState) => [
        styles.item,
        (active || hovered) && styles.itemActive,
        pressed && styles.pressed,
      ]}
    >
      {icon}
      <HText style={[styles.label, active && styles.labelActive]} numberOfLines={1}>{label}</HText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  nav: {
    width: 232,
    backgroundColor: hestia.colors.surface,
    borderRightWidth: 1,
    borderRightColor: hestia.colors.rule,
  },
  content: { padding: hestia.spacing.md, gap: 2 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 20 },
  wordmark: { fontFamily: hestia.fonts.wordmark, fontSize: 24 },
  areasLabel: { paddingHorizontal: 10, paddingTop: 20, paddingBottom: 6 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: hestia.radius.control,
  },
  itemActive: { backgroundColor: hestia.colors.paper },
  label: { flexShrink: 1, fontSize: 15, color: hestia.colors.inkSoft },
  labelActive: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.ink },
  pressed: { opacity: 0.7 },
});
