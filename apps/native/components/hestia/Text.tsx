import { StyleSheet, Text, type TextProps } from 'react-native';
import { hestia } from '../../theme/hestia';

/** Body text in Figtree. Pass a style to set weight, size or colour. */
export function HText({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.base, style]} />;
}

const styles = StyleSheet.create({
  base: {
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
  },
});
