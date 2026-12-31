import { forwardRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useGuardUnsentText } from '../../platform/unsentText';
import { hestia } from '../../theme/hestia';
import { AppText } from './AppText';

type TextFieldProps = TextInputProps & {
  /** Optional caption above the input. */
  label?: string;
  /** Error message below the input; it also changes the border colour. */
  error?: string;
};

/**
 * A bordered text input on the white surface, as in the chat composer and the
 * sign-in screen. Forwards its ref so a screen can focus it; grows when `multiline` is set.
 */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  { label, error, style, multiline, ...rest },
  ref,
) {
  useGuardUnsentText(!!rest.value?.trim());
  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="caption" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        ref={ref}
        multiline={multiline}
        placeholderTextColor={hestia.colors.muted}
        style={[styles.input, multiline && styles.multiline, error ? styles.inputError : null, style]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color="emberInk" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  label: { marginBottom: hestia.spacing.xs },
  input: {
    minHeight: 44,
    backgroundColor: hestia.colors.surface,
    borderColor: hestia.colors.field,
    borderWidth: 1,
    borderRadius: hestia.radius.field,
    paddingHorizontal: hestia.spacing.md,
    paddingVertical: hestia.spacing.sm,
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  inputError: { borderColor: hestia.colors.emberInk },
  error: { marginTop: hestia.spacing.xs },
});
