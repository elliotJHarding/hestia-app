import { StyleSheet, View } from 'react-native';
import type { JobQuestion } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { ChoicePill } from '../hestia/Form';
import { HText } from '../hestia/Text';
import { TextField } from '../ui/TextField';
import { DayPicker } from '../ui/DayPicker';
import type { JobAnswer } from './jobAnswers';

const TYPED = {
  AMOUNT: { placeholder: '£', keyboardType: 'decimal-pad' },
  TIME: { placeholder: '09:30', keyboardType: 'numbers-and-punctuation' },
  TEXT: { placeholder: '', keyboardType: 'default' },
} as const;

/** One question about a web job. Hestia chooses how the member answers it, and the member can leave it empty. */
export function JobQuestionInput({ question, answer, onChange }: {
  question: JobQuestion; answer: JobAnswer; onChange: (answer: JobAnswer) => void;
}) {
  const { kind, text, options, because } = question;
  const { picked, own } = answer;
  return (
    <View style={styles.question}>
      <View>
        <HText style={styles.text}>{text}</HText>
        {because ? <HText style={styles.because}>Hestia’s guess: {because}</HText> : null}
      </View>
      {kind === 'ONE_OF' || kind === 'SEVERAL_OF' || kind === 'YES_NO' ? (
        <Options label={text} options={kind === 'YES_NO' ? ['Yes', 'No'] : options} several={kind === 'SEVERAL_OF'} answer={answer} onChange={onChange} />
      ) : null}
      {kind === 'DATE' ? <DayPicker label={text} value={picked[0] ?? null} onChange={(day) => onChange({ picked: day ? [day] : [], own })} /> : null}
      {kind === 'AMOUNT' || kind === 'TIME' || kind === 'TEXT' ? (
        <TextField {...TYPED[kind]} accessibilityLabel={text} maxLength={80} value={own ?? ''} onChangeText={(typed) => onChange({ picked, own: typed })} />
      ) : null}
    </View>
  );
}

/** A website's own list often ends with one of these. */
const isOther = (option: string) => /\b(something else|other)\b/i.test(option);

function Options({ label, options, several, answer: { picked, own }, onChange }: {
  label: string; options: string[]; several: boolean; answer: JobAnswer; onChange: (answer: JobAnswer) => void;
}) {
  const role = several ? 'checkbox' : 'radio';
  const pick = (option: string) => {
    const others = several ? picked.filter((other) => other !== option) : [];
    onChange({ picked: picked.includes(option) ? others : [...others, option], own: several ? own : null });
  };
  const typeOwn = () => onChange({ picked: several ? picked : [], own: own === null ? '' : null });
  return (
    <>
      <View accessibilityRole={several ? undefined : 'radiogroup'} accessibilityLabel={label} style={styles.options}>
        {options.map((option) => (
          <ChoicePill key={option} label={option} role={role} selected={picked.includes(option)} onPress={() => pick(option)} />
        ))}
        {options.some(isOther) ? null : <ChoicePill label="Something else" role={role} selected={own !== null} onPress={typeOwn} />}
      </View>
      {own !== null ? (
        <TextField autoFocus accessibilityLabel={`${label} Something else`} maxLength={80} value={own} onChangeText={(typed) => onChange({ picked, own: typed })} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  question: { gap: hestia.spacing.sm },
  text: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 22 },
  because: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: hestia.spacing.sm },
});
