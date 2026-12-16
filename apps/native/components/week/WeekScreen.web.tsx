import { StyleSheet, View } from 'react-native';
import { HText } from '../hestia/Text';
import { hestia } from '../../theme/hestia';

/** The week planner needs react-native-pager-view, which has no web build yet. */
export default function WeekScreenWeb() {
  return (
    <View style={styles.box}>
      <HText style={styles.text}>The week planner is on Android only for now.</HText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: hestia.gutter },
  text: { color: hestia.colors.muted, textAlign: 'center' },
});
