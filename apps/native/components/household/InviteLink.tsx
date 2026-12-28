import { Share, StyleSheet, View } from 'react-native';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';

/** An invite, as a row of a card. The link stays on screen, because a browser can have no share sheet. */
export function InviteLink({ link }: { link: string }) {
  return (
    <View style={styles.row}>
      <HText selectable>{link}</HText>
      <HText style={styles.terms}>For one person. Expires in 7 days.</HText>
    </View>
  );
}

/** Opens the share sheet. With none, or when the member closes it, the link on screen is enough. */
export async function shareLink(link: string, message: string): Promise<void> {
  try {
    await Share.share({ message: `${message}: ${link}` });
  } catch {
    // The link is on screen.
  }
}

const styles = StyleSheet.create({
  row: { gap: 2, padding: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  terms: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
});
