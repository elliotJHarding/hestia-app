import { StyleSheet, Text, type TextProps } from 'react-native';
import { hestia } from '../../theme/hestia';

/** Body text in Figtree. Pass a style to set weight, size or colour. */
export function HText({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.base, style]} />;
}

/** The small capitals label above each section, for example "NEEDS YOU". */
export function SectionLabel({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={styles.sectionLabel}>
      {children.toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
  },
  sectionLabel: {
    fontFamily: hestia.fonts.bold,
    fontSize: 12,
    letterSpacing: 1.2,
    color: hestia.colors.muted,
  },
});
