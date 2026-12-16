import { ActivityIndicator, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { hestia } from '../../theme/hestia';
import { AppText } from './AppText';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** Ember fill for the main action (default), or a quiet outline for the others. */
  variant?: 'primary' | 'secondary';
  /** Show a spinner and block presses while an action is in flight. */
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

/**
 * The Hestia button, as on the sign-in screen: `primary` fills with ember,
 * `secondary` is an outline in the field colour. Loading swaps the label for a
 * spinner and disables the press, so callers drive one busy flag.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  const blocked = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.secondary,
        (blocked || pressed) && styles.dimmed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? hestia.colors.surface : hestia.colors.inkSoft} />
      ) : (
        <AppText style={isPrimary ? styles.primaryLabel : styles.secondaryLabel}>{label}</AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    paddingHorizontal: hestia.spacing.lg,
    borderRadius: hestia.radius.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: hestia.colors.ember },
  secondary: { borderWidth: 1, borderColor: hestia.colors.field },
  primaryLabel: { fontFamily: hestia.fonts.bold, color: hestia.colors.surface },
  secondaryLabel: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.inkSoft },
  dimmed: { opacity: 0.6 },
});
