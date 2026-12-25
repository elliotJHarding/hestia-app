import { Image, StyleSheet, View } from 'react-native';
import { useHousePicture, type House } from '@meals_client/core';
import { HouseIcon } from '../hestia/icons';
import { hestia } from '../../theme/hestia';

/** Hestia draws the house as a flat front view, about 1.6 times as wide as it is tall. */
const PICTURE_ASPECT = 1.6;

/**
 * The drawing Hestia made of the house, dressed up when it has a look. A quiet house icon when it has none, or
 * while it loads.
 * The API client fetches it with the member's sign-in, as CarPicture does.
 */
export function HousePicture({ house, width }: { house: House; width: number }) {
  const { data: picture } = useHousePicture(house);
  const size = { width, height: width / PICTURE_ASPECT };

  if (!picture) {
    return (
      <View style={[styles.placeholder, size]}>
        <HouseIcon size={Math.min(48, width / 4)} color={hestia.colors.field} />
      </View>
    );
  }
  return (
    <Image
      accessibilityLabel={`Hestia's drawing of the house${house.look ? `, dressed for ${house.look.name}` : ''}`}
      accessibilityIgnoresInvertColors
      source={{ uri: picture }}
      resizeMode="contain"
      style={size}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
