import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { HText, SectionLabel } from '../hestia/Text';
import { hestia } from '../../theme/hestia';

/** The pieces that the Cars overview, a car's screen, the breakdown screen and the Insurance screens share. */

/** A number plate: pale, so that it reads as a plate without being the loudest thing on the screen. */
export function Plate({ registration, large }: { registration: string; large?: boolean }) {
  return (
    <HText selectable style={[styles.plate, large && styles.plateLarge]}>
      {registration}
    </HText>
  );
}

/** A white card with a small capitals heading, as each section of a car's screen. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <SectionLabel>{title}</SectionLabel>
      </View>
      {children}
    </View>
  );
}

/** A label and its value on one line of a section. */
export function GridRow({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <View style={styles.gridRow}>
      <HText style={styles.gridLabel}>{label}</HText>
      <View style={styles.gridValue}>
        {typeof children === 'string' ? (
          <HText selectable style={[styles.gridText, strong && styles.strong]}>{children}</HText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: hestia.colors.plateRule,
    borderRadius: 4,
    backgroundColor: hestia.colors.plate,
    overflow: 'hidden',
    fontFamily: hestia.fonts.semiBold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: hestia.colors.inkSoft,
  },
  plateLarge: { fontSize: 13 },
  section: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
    overflow: 'hidden',
  },
  sectionHead: { paddingTop: 12, paddingHorizontal: 14, paddingBottom: 6 },
  gridRow: {
    flexDirection: 'row',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  gridLabel: { width: 104, fontSize: 14, color: hestia.colors.muted },
  gridValue: { flex: 1 },
  gridText: { fontSize: 14 },
  strong: { fontFamily: hestia.fonts.semiBold },
  pressed: { opacity: 0.7 },
});
