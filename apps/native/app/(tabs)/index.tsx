import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@meals_client/core';
import { AREAS, type Area } from '../../components/hestia/areas';
import { FlameMark } from '../../components/hestia/icons';
import { HText, SectionLabel } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

/**
 * Home: what needs the household, and the areas.
 * Suggestions and Today come later with Proposals and the calendar summary.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  const openArea = (area: Area) => {
    const href: Href = area.href ?? { pathname: '/chat/[id]', params: { id: 'new', area: area.key } };
    router.push(href);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <HText style={styles.date}>{today}</HText>
          <HText accessibilityRole="header" style={styles.title}>Home</HText>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new' } })}
            style={styles.agentLine}
          >
            <FlameMark size={14} filled={false} />
            <HText style={styles.agentText}>
              {user?.givenName ? `Hi ${user.givenName}. ` : ''}Ask Hestia anything
            </HText>
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionLabel>Needs you</SectionLabel>
          <View style={styles.card}>
            <HText style={styles.empty}>Nothing needs you. Hestia's suggestions will show here.</HText>
          </View>
        </View>

        <View style={styles.section}>
          <SectionLabel>Areas</SectionLabel>
          <View style={styles.grid}>
            {AREAS.map((area) => (
              <Pressable
                key={area.key}
                accessibilityRole="button"
                accessibilityLabel={area.href ? `Open ${area.name}` : `New chat in ${area.name}`}
                onPress={() => openArea(area)}
                style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
              >
                <area.Icon />
                <View style={styles.tileText}>
                  <HText style={styles.tileName}>{area.name}</HText>
                  <HText style={styles.tileHint}>{area.href ? 'Week plan and shop' : 'Ask Hestia'}</HText>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { padding: hestia.gutter, paddingTop: 24, gap: 16 },
  date: { fontSize: 13, color: hestia.colors.muted },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28, marginTop: 2, marginBottom: 6 },
  agentLine: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  agentText: { fontSize: 13, color: hestia.colors.muted },
  section: { gap: 8 },
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  empty: { fontSize: 14, color: hestia.colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  pressed: { opacity: 0.7 },
  tileText: { flexShrink: 1 },
  tileName: { fontFamily: hestia.fonts.semiBold, fontSize: 15 },
  tileHint: { fontSize: 12, color: hestia.colors.muted },
});
