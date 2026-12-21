import { StyleSheet } from 'react-native';
import { HText } from '../hestia/Text';
import { hestia } from '../../theme/hestia';

/** A number plate: pale, so that it reads as a plate without being the loudest thing on the screen. */
export function Plate({ registration, large }: { registration: string; large?: boolean }) {
  return (
    <HText selectable style={[styles.plate, large && styles.plateLarge]}>
      {registration}
    </HText>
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
});
