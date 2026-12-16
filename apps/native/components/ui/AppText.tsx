import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { hestia } from '../../theme/hestia';

/** The type scale of the mockups, all in Figtree. */
export type AppTextVariant = 'title' | 'heading' | 'subheading' | 'body' | 'bodyStrong' | 'caption';

type AppTextProps = TextProps & {
  variant?: AppTextVariant;
  /** Override the variant's colour with a theme colour. */
  color?: keyof typeof hestia.colors;
};

/**
 * Text on the Hestia type scale. Screens pick a `variant` rather than set
 * fontFamily, fontSize and colour, so the scale stays in one place.
 */
export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  const colorStyle: TextStyle | undefined = color ? { color: hestia.colors[color] } : undefined;
  return <Text style={[styles[variant], colorStyle, style]} {...rest} />;
}

const styles = StyleSheet.create({
  title: { fontFamily: hestia.fonts.bold, fontSize: 28, color: hestia.colors.ink },
  heading: { fontFamily: hestia.fonts.bold, fontSize: 20, color: hestia.colors.ink },
  subheading: { fontFamily: hestia.fonts.semiBold, fontSize: 17, color: hestia.colors.ink },
  body: { fontFamily: hestia.fonts.regular, fontSize: 15, color: hestia.colors.ink },
  bodyStrong: { fontFamily: hestia.fonts.semiBold, fontSize: 15, color: hestia.colors.ink },
  caption: { fontFamily: hestia.fonts.regular, fontSize: 13, color: hestia.colors.muted },
});
