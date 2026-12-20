import type { ReactNode } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { DateSource } from '@meals_client/core';
import { BackIcon, CheckIcon } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/**
 * The pieces of the help screens that work with no signal: "Broken down" for a car, and
 * "Something wrong?" for the house. The phone keeps a copy of what they show (platform/offlineCopy.ts).
 */

/** Opens the phone's dialler. The server keeps only digits, spaces, +, - and brackets in a phone number. */
export const callPhone = (phone: string) => void Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);

/** "From an RAC email, 2 May": where the number came from, so a member can check it. */
export function phoneSource(provider: string | null, source: DateSource | null | undefined, basis: string | null | undefined) {
  if (basis) return basis;
  if (source === 'MEMBER') return 'You typed it';
  if (source === 'EMAIL') return provider ? `From a ${provider} email` : 'From an email';
  return null;
}

/** Back to the area, and, on the phone, that the screen works with no signal. */
export function HelpTopBar({ backLabel, fallback, saved }: { backLabel: string; fallback: Href; saved: boolean }) {
  const router = useRouter();
  return (
    <View style={styles.topBar}>
      <Pressable
        accessibilityRole="link"
        onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
        style={styles.back}
      >
        <BackIcon />
        <HText style={styles.backLabel}>{backLabel}</HText>
      </Pressable>
      {Platform.OS !== 'web' && saved ? (
        <View style={styles.saved}>
          <CheckIcon size={13} color={hestia.colors.muted} />
          <HText style={styles.savedText}>Saved on this phone</HText>
        </View>
      ) : null}
    </View>
  );
}

/** A large card that calls a number, or with no onPress, says what to do. */
export function CallCard({
  colour, icon, title, detail, aside, onPress,
}: {
  colour: string;
  icon: ReactNode;
  title: string;
  detail: string;
  aside?: string | null;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${title}, ${detail}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.call, { backgroundColor: colour }, pressed && styles.pressed]}
    >
      {icon}
      <View style={styles.callText}>
        <HText style={styles.callTitle}>{title}</HText>
        <HText style={styles.callDetail}>{detail}</HText>
      </View>
      {aside ? <HText style={styles.callAside}>{aside}</HText> : null}
    </Pressable>
  );
}

/** A provider and its phone number, which a tap calls, and where the number came from. */
export function PhoneValue({ name, phone, source }: { name: string; phone: string | null; source: string | null }) {
  if (!phone) return <HText style={styles.strongText}>{name}</HText>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Call ${name}, ${phone}`} onPress={() => callPhone(phone)}>
      <HText selectable style={styles.strongText}>
        {`${name}, `}
        <HText style={styles.phoneLink}>{phone}</HText>
      </HText>
      {source ? <HText style={styles.phoneSource}>{source}</HText> : null}
    </Pressable>
  );
}

/** The line at the foot of a help screen. */
export function HelpNote() {
  return (
    <HText style={styles.note}>
      {Platform.OS === 'web'
        ? 'Each number shows the email it came from. Press and hold a number to copy it.'
        : 'This screen works with no signal: the phone keeps a copy. Each number shows the email it came from. Press and hold a number to copy it.'}
    </HText>
  );
}

export const helpStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: {
    width: '100%',
    maxWidth: hestia.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: hestia.gutter,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },
  title: { fontFamily: hestia.fonts.bold, fontSize: 26 },
});

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  savedText: { fontSize: 12, color: hestia.colors.muted },
  call: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: hestia.radius.card },
  callText: { flex: 1 },
  callTitle: { fontFamily: hestia.fonts.bold, fontSize: 16, color: hestia.colors.surface },
  callDetail: { fontSize: 13, color: hestia.colors.surface, opacity: 0.9 },
  callAside: { maxWidth: 110, fontSize: 12, textAlign: 'right', color: hestia.colors.surface, opacity: 0.75 },
  strongText: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  phoneLink: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.emberDeep },
  phoneSource: { marginTop: 2, fontSize: 12, color: hestia.colors.muted },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
