import type { ReactNode } from 'react';
import { useRouter, type Href } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../ui/Button';
import { BackIcon } from './icons';
import { HText } from './Text';
import { contentColumn, hestia } from '../../theme/hestia';

/** An add or edit screen of an area: back to the area, a title, the fields, and Save. */
export function FormScreen({
  backLabel, backHref, title, children, onSave, saveLabel = 'Save', saving, error, footer,
}: {
  backLabel: string;
  backHref: Href;
  title: string;
  children: ReactNode;
  onSave: () => void;
  saveLabel?: string;
  saving: boolean;
  error: string | null;
  /** Under Save, for example the delete button. */
  footer?: ReactNode;
}) {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace(backHref));
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable accessibilityRole="link" onPress={back} style={styles.back}>
            <BackIcon />
            <HText style={styles.backLabel}>{backLabel}</HText>
          </Pressable>
          <HText accessibilityRole="header" style={styles.title}>{title}</HText>
          {children}
          {error ? <HText accessibilityLiveRegion="polite" style={styles.error}>{error}</HText> : null}
          <Button label={saveLabel} onPress={onSave} loading={saving} />
          {footer}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A row of choices, of which one (or none, when optional) is selected. */
export function Choices<T extends string>({
  label, options, value, onChange, optional = false,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  optional?: boolean;
}) {
  return (
    <View style={styles.choicesWrap}>
      <HText style={styles.choicesLabel}>{label}</HText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.choices}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <ChoicePill
              key={option.value} label={option.label} selected={selected}
              onPress={() => onChange(selected && optional ? null : option.value)}
            />
          );
        })}
      </View>
    </View>
  );
}

/** One of the choices. A checkbox when the member can select several. */
export function ChoicePill({ label, selected, role = 'radio', onPress }: {
  label: string; selected: boolean; role?: 'radio' | 'checkbox'; onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <HText style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</HText>
    </Pressable>
  );
}

/** Text to a value for the server: blank is null. */
export const textOrNull = (text: string): string | null => (text.trim() ? text.trim() : null);

/** A typed number: blank is null, text that is not a number is undefined. Commas are allowed (28,450). */
export function numberOrNull(text: string): number | null | undefined {
  const value = text.replace(/,/g, '').trim();
  if (!value) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

export const numberText = (value: number | null): string => (value === null ? '' : String(value));

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  flex: { flex: 1 },
  content: {
    ...contentColumn,
    padding: hestia.gutter,
    paddingTop: hestia.spacing.md,
    gap: hestia.spacing.lg,
  },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, alignSelf: 'flex-start' },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28 },
  error: { fontSize: 14, color: hestia.colors.emberInk },
  choicesWrap: { gap: hestia.spacing.xs },
  choicesLabel: { fontSize: 13, color: hestia.colors.muted },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: hestia.spacing.sm },
  choice: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: hestia.radius.pill,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    backgroundColor: hestia.colors.surface,
  },
  choiceSelected: { backgroundColor: hestia.colors.ink, borderColor: hestia.colors.ink },
  choiceText: { fontSize: 14 },
  choiceTextSelected: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.surface },
});
