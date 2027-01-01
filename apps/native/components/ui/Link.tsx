import { Pressable, StyleSheet } from 'react-native';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';

/** A quiet action in words. */
export function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress} style={styles.area}>
      <HText style={styles.label}>{label}</HText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  area: { alignSelf: 'flex-start' },
  label: { fontFamily: hestia.fonts.semiBold, fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
