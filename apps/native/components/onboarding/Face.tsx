import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { HText } from '../hestia/Text';
import { hestia } from '../../theme/hestia';

const SIZE = 72;

/** A person's Google photo, or their initial when there is none or it does not load. */
export function Face({ name, pictureUrl }: { name: string; pictureUrl?: string | null }) {
  const [failed, setFailed] = useState(false);
  if (pictureUrl && !failed) {
    return (
      <Image
        accessibilityLabel={name}
        accessibilityIgnoresInvertColors
        source={{ uri: pictureUrl }}
        onError={() => setFailed(true)}
        style={styles.face}
      />
    );
  }
  return (
    <View accessibilityLabel={name} style={[styles.face, styles.initial]}>
      <HText style={styles.letter}>{name.charAt(0).toUpperCase()}</HText>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  initial: { alignItems: 'center', justifyContent: 'center', backgroundColor: hestia.colors.chip },
  letter: { fontFamily: hestia.fonts.semiBold, fontSize: 30, lineHeight: 36, color: hestia.colors.stone },
});
