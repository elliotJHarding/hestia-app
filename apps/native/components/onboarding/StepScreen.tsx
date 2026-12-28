import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlameMark } from '../hestia/icons';
import { HText } from '../hestia/Text';
import { hestia } from '../../theme/hestia';

interface StepScreenProps {
  title: string;
  intro?: string;
  /** Someone's face, above the title. */
  face?: ReactNode;
  children?: ReactNode;
  /** What to press, at the bottom of the screen. */
  actions?: ReactNode;
  onSkip?: () => void;
  skipLabel?: string;
}

/** One thing on its own screen: a title, a sentence, and what to press. A screen with no fields sits in the middle. */
export function StepScreen({ title, intro, face, children, actions, onSkip, skipLabel = 'Skip' }: StepScreenProps) {
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.panel}>
            <View style={styles.top}>
              <FlameMark size={28} />
              {onSkip ? <TextButton label={skipLabel} onPress={onSkip} /> : null}
            </View>
            <View style={[styles.body, !children && styles.middle]}>
              {face}
              <View style={styles.head}>
                <HText accessibilityRole="header" style={styles.title}>{title}</HText>
                {intro ? <HText style={styles.intro}>{intro}</HText> : null}
              </View>
              {children}
            </View>
            {actions ? <View style={styles.actions}>{actions}</View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** The quieter choice, under the button or at the top. */
export function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.textButton, (pressed || disabled) && styles.dimmed]}
    >
      <HText style={styles.textButtonLabel}>{label}</HText>
    </Pressable>
  );
}

export function StepError({ children }: { children: string | null }) {
  return children ? <HText accessibilityLiveRegion="polite" style={styles.error}>{children}</HText> : null;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: hestia.gutter },
  // On a phone it fills the screen. In a tall browser window the button stays near the words.
  panel: { flexGrow: 1, width: '100%', maxWidth: 440, maxHeight: 760, gap: hestia.spacing.xl },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  body: { flexGrow: 1, gap: hestia.spacing.lg },
  middle: { justifyContent: 'center' },
  head: { gap: 6 },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28, lineHeight: 34 },
  intro: { fontSize: 16, lineHeight: 24, color: hestia.colors.inkSoft },
  actions: { gap: hestia.spacing.xs },
  textButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: hestia.spacing.sm },
  textButtonLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.muted },
  dimmed: { opacity: 0.6 },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
