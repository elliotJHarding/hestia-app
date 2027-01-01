import { StyleSheet, View } from 'react-native';
import type { CalendarUse } from '@meals_client/core';
import { hestia } from '../../theme/hestia';

export const USE_LABEL: Record<CalendarUse, string> = {
  EVENTS: 'Read and add',
  READ_ONLY: 'Read only',
  IGNORED: 'Off',
};

/** A calendar's colour, as the member knows it from Google Calendar. */
export function CalendarSwatch({ colour }: { colour: string | null }) {
  return <View style={[styles.swatch, { backgroundColor: colour ?? hestia.colors.rule }]} />;
}

const styles = StyleSheet.create({
  swatch: { width: 14, height: 14, borderRadius: 4 },
});
