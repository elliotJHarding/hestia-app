import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { hestia } from '../../theme/hestia';
import { Link } from '../ui/Link';
import { FlameLoader } from './FlameLoader';
import { CheckIcon } from './icons';
import { HText } from './Text';

export function Step({ text }: { text: string }) {
  return (
    <View style={styles.step}>
      <CheckIcon size={14} color={hestia.colors.emberDeep} />
      <HText style={styles.stepText}>{text}</HText>
    </View>
  );
}

/** What Hestia did in its browser, for a member who wants to know. */
export function DoneSteps({ steps }: { steps: string[] }) {
  const [isOpen, setIsOpen] = useState(false);
  if (steps.length === 0) return null;
  return (
    <>
      {isOpen ? steps.map((step, index) => <Step key={index} text={step} />) : null}
      <Link label={isOpen ? 'Hide what I did' : 'See what I did'} onPress={() => setIsOpen(!isOpen)} />
    </>
  );
}

/** The flame burns while Hestia works, beside the steps it took and what it does now. */
export function Thinking({ steps, activity }: { steps: string[]; activity: string }) {
  return (
    <View style={styles.thinking} accessibilityLabel="Hestia is working">
      <FlameLoader size={30} />
      <View style={styles.steps}>
        {steps.map((step, index) => <Step key={index} text={step} />)}
        <HText style={styles.thinkingText}>{activity}…</HText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  thinking: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, alignSelf: 'flex-start', maxWidth: '100%' },
  steps: { flexShrink: 1, gap: 8, paddingTop: 5 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepText: { flexShrink: 1, fontSize: 14, lineHeight: 19, color: hestia.colors.inkSoft },
  thinkingText: { fontSize: 14, lineHeight: 19, color: hestia.colors.muted },
});
