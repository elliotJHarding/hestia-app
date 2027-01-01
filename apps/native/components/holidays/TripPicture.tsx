import { Image, StyleSheet, View } from 'react-native';
import { useTripPicture, type Trip } from '@meals_client/core';
import { HolidaysIcon } from '../hestia/icons';
import { hestia } from '../../theme/hestia';

/** Hestia draws each place in the landscape shape of a postcard. */
const PICTURE_ASPECT = 1.5;

/** Hestia's drawing of the place, or a quiet plane when it has none, or while it loads. */
export function TripPicture({ trip, width }: { trip: Trip; width: number }) {
  const { data: picture } = useTripPicture(trip);
  const size = { width, height: width / PICTURE_ASPECT };

  if (!picture) {
    return (
      <View style={[styles.placeholder, size]}>
        <HolidaysIcon size={Math.min(40, width / 3)} color={hestia.colors.field} />
      </View>
    );
  }
  return <Image accessibilityIgnoresInvertColors source={{ uri: picture }} resizeMode="contain" style={size} />;
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
