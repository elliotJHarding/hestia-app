import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAnswerQuestion, type Question } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { messageOf } from '../profile/messageOf';
import { TextField } from '../ui/TextField';
import { foodAnswerOf, foodRulesOf } from './questions';

interface AnswerFormProps {
  question: Question;
  /** Called before the answer goes to the server, which can refuse it. */
  onSend?: () => void;
  onAnswered?: () => void;
  /** The control at the end of the form, for example "Don't ask this". */
  dismiss?: ReactNode;
}

/** The ways to answer a question: a quick answer or the member's own words. Food rules take several at once. */
export function AnswerForm({ question, onSend, onAnswered, dismiss }: AnswerFormProps) {
  const save = useAnswerQuestion();
  const answer = (text: string) => {
    onSend?.();
    save.mutate({ question, answer: text }, { onSuccess: onAnswered });
  };
  const Form = question.kind === 'FOOD_RULES' ? FoodRulesForm : Choice;
  return (
    <View style={styles.form}>
      <Form question={question} saving={save.isPending} onAnswer={answer} dismiss={dismiss} />
      {save.isError ? (
        <HText accessibilityRole="alert" style={styles.error}>
          {messageOf(save.error, 'The answer was not saved. Try again.')}
        </HText>
      ) : null}
    </View>
  );
}

interface FormProps {
  question: Question;
  saving: boolean;
  onAnswer: (answer: string) => void;
  dismiss?: ReactNode;
}

function Choice({ question, saving, onAnswer, dismiss }: FormProps) {
  const [typing, setTyping] = useState(false);
  const [words, setWords] = useState('');

  if (typing) {
    const send = () => words.trim() && onAnswer(words.trim());
    return (
      <>
        <View style={styles.sendLine}>
          <View style={styles.sendField}>
            <TextField label="Your answer" accessibilityLabel="Your answer" autoFocus maxLength={500} value={words}
              onChangeText={setWords} onSubmitEditing={send} returnKeyType="send" />
          </View>
          <MainButton label="Send" disabled={saving || !words.trim()} onPress={send} />
        </View>
        <TextButton label="Back" onPress={() => setTyping(false)} />
      </>
    );
  }
  return (
    <>
      <View style={styles.chips}>
        {question.answers.map(({ answer }) => (
          <Chip key={answer} label={answer} disabled={saving} onPress={() => onAnswer(answer)} />
        ))}
      </View>
      <View style={styles.footer}>
        <TextButton label="Type an answer" onPress={() => setTyping(true)} />
        {dismiss}
      </View>
    </>
  );
}

function FoodRulesForm({ question, saving, onAnswer, dismiss }: FormProps) {
  const [saved] = useState(() => foodRulesOf(question));
  const [picked, setPicked] = useState(saved.picked);
  const [others, setOthers] = useState(saved.others);
  const hasRules = picked.length > 0 || others.trim().length > 0;
  const toggle = (rule: string) =>
    setPicked((now) => (now.includes(rule) ? now.filter((other) => other !== rule) : [...now, rule]));

  return (
    <View style={styles.foodRules}>
      <View style={styles.chips}>
        {question.answers.map(({ answer }) => (
          <Chip key={answer} label={answer} picked={picked.includes(answer)} disabled={saving} onPress={() => toggle(answer)} />
        ))}
      </View>
      <TextField label="Anything else, and who it is for" accessibilityLabel="Anything else, and who it is for"
        maxLength={500} value={others} onChangeText={setOthers} />
      <View style={styles.footer}>
        <MainButton
          label={hasRules ? 'Save' : 'Nothing to avoid'}
          disabled={saving}
          onPress={() => onAnswer(foodAnswerOf({ picked, others }))}
        />
        {dismiss}
      </View>
    </View>
  );
}

/** A quick answer. picked is set only where a member can pick several. */
function Chip({ label, picked, disabled, onPress }: { label: string; picked?: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole={picked === undefined ? 'button' : 'checkbox'}
      accessibilityState={picked === undefined ? { disabled } : { disabled, checked: picked }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, picked && styles.chipPicked, (pressed || disabled) && styles.dimmed]}
    >
      <HText style={[styles.chipLabel, picked && styles.chipLabelPicked]}>{label}</HText>
    </Pressable>
  );
}

function MainButton({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.main, (pressed || disabled) && styles.dimmed]}
    >
      <HText style={styles.mainLabel}>{label}</HText>
    </Pressable>
  );
}

export function TextButton({ label, muted, onPress }: { label: string; muted?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.text, pressed && styles.dimmed]}>
      <HText style={[styles.textLabel, muted && styles.textMuted]}>{label}</HText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: { gap: 6 },
  foodRules: { gap: 12, paddingTop: 6, paddingBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 15,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.pill,
  },
  chipPicked: { backgroundColor: hestia.colors.ink, borderColor: hestia.colors.ink },
  chipLabel: { fontFamily: hestia.fonts.medium, fontSize: 14 },
  chipLabelPicked: { fontFamily: hestia.fonts.bold, color: hestia.colors.surface },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sendLine: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  sendField: { flex: 1 },
  main: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.ember,
  },
  mainLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  text: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  textLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  textMuted: { fontFamily: hestia.fonts.medium, color: hestia.colors.muted },
  error: { fontSize: 13, lineHeight: 18, color: hestia.colors.problem },
  dimmed: { opacity: 0.6 },
});
