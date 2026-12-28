import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';

/** The button at the end of a row, for example "Connect". */
export function RowButton({ label, onPress, loading = false }: { label: string; onPress: () => void; loading?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-busy={loading}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || loading) && styles.dimmed]}
    >
      {loading ? <ActivityIndicator color={hestia.colors.inkSoft} /> : <HText style={styles.buttonLabel}>{label}</HText>}
    </Pressable>
  );
}

/** The switch at the end of a row. label is what it turns on, for screen readers. */
export function RowSwitch({ label, on, onChange, disabled = false }: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      aria-checked={on}
      disabled={disabled}
      hitSlop={10}
      onPress={() => onChange(!on)}
      style={[styles.track, on && styles.trackOn, disabled && styles.dimmed]}
    >
      <View style={[styles.knob, on && styles.knobOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    minWidth: 44,
    paddingHorizontal: hestia.spacing.md,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  track: { width: 40, height: 24, padding: 2, borderRadius: 12, backgroundColor: hestia.colors.field },
  trackOn: { backgroundColor: hestia.colors.ink },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: hestia.colors.surface },
  knobOn: { alignSelf: 'flex-end' },
  dimmed: { opacity: 0.6 },
});
