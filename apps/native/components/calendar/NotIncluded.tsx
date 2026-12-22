import { StyleSheet } from 'react-native';
import { HText } from '../hestia/Text';
import { hestia } from '../../theme/hestia';

/** Says whose calendars are missing, so that an empty screen never looks like a quiet week. */
export function NotIncluded({ members }: { members: string[] }) {
  if (members.length === 0) return null;
  return (
    <HText style={styles.note}>
      Not included: {members.join(', ')}. Hestia could not read their calendars. They can link Google in Household.
    </HText>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
});
