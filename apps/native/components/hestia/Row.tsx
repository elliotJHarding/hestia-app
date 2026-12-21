import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useLogo } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { STATUS_INK, type StatusTone } from './Status';
import { HText } from './Text';

/**
 * The parts of every area screen. No card has a heading: a row must be clear alone, from its mark (a logo, a
 * picture or an icon), its title and its words. "Warranty to Feb 2027", never "Feb 2027" under "Warranties".
 */

/** A white card of rows. label is for screen readers only. */
export function Card({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View role="group" accessibilityLabel={label} style={styles.card}>
      {/* Each row draws the line above it. The first row's line slides under the card's edge. */}
      <View style={styles.rows}>{children}</View>
    </View>
  );
}

/** What a row is about, at a glance: the logo of the organisation it names, or else its icon. */
export function Mark({ logo, icon, large }: { logo?: string | null; icon: ReactNode; large?: boolean }) {
  const { data: image } = useLogo(logo);
  return (
    <View style={[styles.mark, large && styles.markLarge, image ? styles.markLogo : null]}>
      {image ? (
        <Image
          accessibilityIgnoresInvertColors
          source={{ uri: image }}
          resizeMode="contain"
          style={large ? styles.logoLarge : styles.logo}
        />
      ) : (
        icon
      )}
    </View>
  );
}

export interface RowProps {
  mark?: ReactNode;
  title: string;
  detail?: string | null;
  /** Where the facts came from, or what to check, in small grey words. */
  note?: string | null;
  /** The row's figure, at its end: "£118". */
  value?: string | null;
  /** A few words under the value, or alone: "Renews 2 Mar". Only soon and problem have colour. */
  state?: string | null;
  tone?: StatusTone;
  onPress?: () => void;
  accessibilityHint?: string;
  /** A control at the end of the row, for example a call button. */
  action?: ReactNode;
  /** More about the row, under its line, for example a bar. */
  children?: ReactNode;
}

export function Row({ mark, title, detail, note, value, state, tone = 'ok', onPress, accessibilityHint, action, children }: RowProps) {
  const exception = tone === 'soon' || tone === 'problem';
  const line = (
    <>
      {mark}
      <View style={styles.text}>
        <HText style={styles.title}>{title}</HText>
        {detail ? <HText style={styles.detail}>{detail}</HText> : null}
        {note ? <HText style={styles.note}>{note}</HText> : null}
      </View>
      {value || state ? (
        <View style={styles.end}>
          {value ? <HText style={styles.value}>{value}</HText> : null}
          {state ? <HText style={[styles.state, exception && { color: STATUS_INK[tone] }]}>{state}</HText> : null}
        </View>
      ) : null}
    </>
  );
  return (
    <View style={styles.row}>
      <View style={styles.line}>
        {onPress ? (
          <Pressable
            accessibilityRole="link"
            accessibilityHint={accessibilityHint}
            onPress={onPress}
            style={({ pressed }) => [styles.press, pressed && styles.pressed]}
          >
            {line}
          </Pressable>
        ) : (
          <View style={styles.press}>{line}</View>
        )}
        {action}
      </View>
      {children}
    </View>
  );
}

/** A row that is only a link, for example "Edit the house". */
export function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <HText style={styles.linkLabel}>{label}</HText>
    </Pressable>
  );
}

/** A plain fact: a label that is clear alone, and its value. "Contract ends", never "Ends". */
export function FactRow({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <View style={styles.fact}>
      <HText style={styles.factLabel}>{label}</HText>
      <View style={styles.factValue}>
        {typeof children === 'string' ? (
          <HText selectable style={[styles.factText, strong && styles.factStrong]}>{children}</HText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
    overflow: 'hidden',
  },
  rows: { marginTop: -1 },
  mark: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hestia.colors.paper,
    overflow: 'hidden',
  },
  markLarge: { width: 60, height: 60, borderRadius: 14 },
  markLogo: { backgroundColor: hestia.colors.surface, borderWidth: 1, borderColor: hestia.colors.rule },
  logo: { width: 28, height: 28, borderRadius: 5 },
  logoLarge: { width: 44, height: 44, borderRadius: 8 },
  row: { gap: 10, paddingVertical: 11, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  line: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  press: { flex: 1, minWidth: 0, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0, gap: 1 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  note: { fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  end: { maxWidth: '42%', alignItems: 'flex-end', gap: 1 },
  value: { fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20, textAlign: 'right' },
  state: { fontSize: 13, lineHeight: 18, textAlign: 'right', color: hestia.colors.muted },
  link: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  linkLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  fact: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  factLabel: { width: 118, fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  factValue: { flex: 1, minWidth: 0 },
  factText: { fontSize: 14, lineHeight: 20 },
  factStrong: { fontFamily: hestia.fonts.semiBold },
  pressed: { opacity: 0.7 },
});
