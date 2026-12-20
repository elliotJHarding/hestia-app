import { Image, StyleSheet, View } from 'react-native';
import { useVehiclePicture, type Vehicle } from '@meals_client/core';
import { CarsIcon } from '../hestia/icons';
import { hestia } from '../../theme/hestia';

/** Hestia draws each car as a flat side view, about twice as wide as it is tall. */
const PICTURE_ASPECT = 2;

/**
 * The picture Hestia drew of the car, or a quiet car icon when it has none, or while it loads.
 * The API client fetches it with the member's sign-in, on web and on the phone.
 */
export function CarPicture({ vehicle, width }: { vehicle: Vehicle; width: number }) {
  const { data: picture } = useVehiclePicture(vehicle);
  const size = { width, height: width / PICTURE_ASPECT };

  if (!picture) {
    return (
      <View style={[styles.placeholder, size]}>
        <CarsIcon size={Math.min(40, width / 3)} color={hestia.colors.field} />
      </View>
    );
  }
  return <Image accessibilityIgnoresInvertColors source={{ uri: picture }} resizeMode="contain" style={size} />;
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
