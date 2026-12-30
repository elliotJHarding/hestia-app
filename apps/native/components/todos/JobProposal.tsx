import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  useAskForWebJob, useAuth, useHouse, useHouseholdStatus, useWebJobPlan, type JobQuestion, type Todo,
} from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Thinking } from '../hestia/Thinking';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { rememberApproval } from './approvedJobs';
import { answerLine, firstAnswer, isUnreadable, type JobAnswer } from './jobAnswers';
import { readBrief, sharedLine } from './jobBrief';
import { JobQuestionInput } from './JobQuestionInput';

/** Hestia says what it will do for a todo, and the member taps once. Hestia's browser gets these words and no others. */
export function JobProposal({ todo, onStarted }: { todo: Todo; onStarted: () => void }) {
  const { data: plan, isError } = useWebJobPlan(todo.id);
  const details = useMembersDetails();
  const [writesAlone, setWritesAlone] = useState(false);

  if (!writesAlone && plan?.state === 'READY') {
    return <Proposal todo={todo} firstBrief={plan.brief ?? ''} questions={plan.questions} onStarted={onStarted} />;
  }
  if (!writesAlone && !isError && plan?.state !== 'FAILED') {
    return (
      <View style={styles.part}>
        <Thinking steps={[]} activity="Checking what I already know, so you don’t have to type it" />
        <Link label="Write it myself" onPress={() => setWritesAlone(true)} />
      </View>
    );
  }
  if (details === undefined) return <Thinking steps={[]} activity="Getting your details" />;
  return <Proposal todo={todo} firstBrief={ownBrief(todo, details)} questions={[]} startsOpen onStarted={onStarted} />;
}

const ownBrief = (todo: Todo, details: string) =>
  [[todo.title, todo.notes].filter(Boolean).join('\n'), details && `Details for forms:\n${details}`].filter(Boolean).join('\n\n');

/** What Hestia knows that a website's form often asks for, or undefined while it loads. */
function useMembersDetails(): string | undefined {
  const { user, loading } = useAuth();
  const house = useHouse();
  const household = useHouseholdStatus(true);
  if (loading || house.isLoading || household.isLoading) return undefined;
  const known = { Name: user?.name, Email: household.data?.email, Address: house.data?.address, Postcode: house.data?.postcode };
  return Object.entries(known).filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join('\n');
}

function Proposal({ todo, firstBrief, questions, startsOpen = false, onStarted }: {
  todo: Todo; firstBrief: string; questions: JobQuestion[]; startsOpen?: boolean; onStarted: () => void;
}) {
  const ask = useAskForWebJob();
  const [brief, setBrief] = useState(firstBrief);
  const [isOpen, setIsOpen] = useState(startsOpen);
  const [answers, setAnswers] = useState<JobAnswer[]>(() => questions.map(firstAnswer));
  const [error, setError] = useState<string | null>(null);
  const read = readBrief(brief);

  const goAhead = async () => {
    if (!brief.trim()) return setError('Say what Hestia should do.');
    const unread = questions.find((question, index) => isUnreadable(question, answers[index]));
    if (unread) return setError(`Hestia can’t read your answer to “${unread.text}”`);
    const words = [brief.trim(), ...questions.map((question, index) => answerLine(question, answers[index]))].join('\n');
    if (words.length > LONGEST_JOB) return setError('That’s more than Hestia can take. Please make it shorter.');
    setError(null);
    try {
      const job = await ask.mutateAsync({ todoId: todo.id, brief: words });
      rememberApproval(job.id, words);
      onStarted();
    } catch {
      setError('Hestia couldn’t start. Please try again.');
    }
  };

  return (
    <View style={styles.part}>
      {isOpen ? (
        <TextField label="What Hestia will do" value={brief} onChangeText={setBrief} multiline maxLength={1500} style={styles.brief} />
      ) : (
        <>
          <HText style={styles.task}>{read.task}</HText>
          <Link label="Change this" onPress={() => setIsOpen(true)} />
        </>
      )}
      {questions.map((question, index) => (
        <JobQuestionInput
          key={question.text} question={question} answer={answers[index]}
          onChange={(answer) => {
            setError(null);
            setAnswers((given) => given.map((old, at) => (at === index ? answer : old)));
          }}
        />
      ))}
      {isOpen ? null : <SharedDetails line={sharedLine(read)} details={read.details} />}
      {error ? <HText accessibilityLiveRegion="polite" style={styles.error}>{error}</HText> : null}
      <Button label="Go ahead" onPress={goAhead} loading={ask.isPending} />
      <HText style={styles.quiet}>I’ll check with you before I book or send anything. You pay yourself.</HText>
    </View>
  );
}

/** One line. The values show on request, and the member changes them where Hestia keeps them. */
function SharedDetails({ line, details }: { line: string | null; details: { label: string; value: string }[] }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  if (!line) return null;
  return (
    <View style={styles.shared}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} hitSlop={10} onPress={() => setIsOpen(!isOpen)}>
        <HText style={styles.quiet}>{line} <HText style={styles.link}>{isOpen ? 'Hide' : 'See them'}</HText></HText>
      </Pressable>
      {isOpen ? (
        <>
          {details.map(({ label, value }) => <HText key={`${label} ${value}`} selectable style={styles.detail}>{label ? `${label}: ` : ''}{value}</HText>)}
          <Link label="Change your address" onPress={() => router.push('/house/edit')} />
        </>
      ) : null}
    </View>
  );
}

export function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress} style={styles.linkArea}>
      <HText style={styles.link}>{label}</HText>
    </Pressable>
  );
}

/** The server takes no more. */
const LONGEST_JOB = 2000;

const styles = StyleSheet.create({
  part: { gap: 14 },
  task: { fontSize: 16, lineHeight: 23 },
  brief: { minHeight: 180 },
  shared: { gap: 6 },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  detail: { fontSize: 14, lineHeight: 20 },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.problem },
  linkArea: { alignSelf: 'flex-start' },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
