import { StyleSheet } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { hestia } from '../../theme/hestia';

/**
 * Text that Hestia writes, which comes as markdown. Each weight is its own
 * Figtree font, so bold sets the font family, not fontWeight.
 */
export function HMarkdown({ children }: { children: string }) {
  return <Markdown style={styles}>{children}</Markdown>;
}

const body = {
  fontFamily: hestia.fonts.regular,
  fontSize: 15,
  lineHeight: 22,
  color: hestia.colors.ink,
};

const styles = StyleSheet.create({
  body,
  paragraph: { marginTop: 0, marginBottom: 8 },
  strong: { fontFamily: hestia.fonts.bold, fontWeight: 'normal' },
  em: { fontStyle: 'italic' },
  heading1: { ...body, fontFamily: hestia.fonts.bold, fontSize: 19, lineHeight: 26, marginBottom: 6 },
  heading2: { ...body, fontFamily: hestia.fonts.bold, fontSize: 17, lineHeight: 24, marginBottom: 6 },
  heading3: { ...body, fontFamily: hestia.fonts.semiBold, marginBottom: 4 },
  bullet_list: { marginBottom: 8 },
  ordered_list: { marginBottom: 8 },
  list_item: { marginBottom: 4 },
  link: { color: hestia.colors.emberDeep, textDecorationLine: 'underline' },
  code_inline: {
    fontFamily: 'monospace',
    fontSize: 14,
    backgroundColor: hestia.colors.ruleSoft,
    borderWidth: 0,
    paddingHorizontal: 4,
  },
  fence: {
    fontFamily: 'monospace',
    fontSize: 13,
    backgroundColor: hestia.colors.ruleSoft,
    borderWidth: 0,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  blockquote: {
    backgroundColor: 'transparent',
    borderLeftWidth: 3,
    borderLeftColor: hestia.colors.emberRule,
    paddingLeft: 10,
    marginLeft: 0,
  },
  hr: { backgroundColor: hestia.colors.rule, marginVertical: 10 },
  table: { borderColor: hestia.colors.rule, borderRadius: 6, marginBottom: 8 },
  tr: { borderColor: hestia.colors.rule },
});
