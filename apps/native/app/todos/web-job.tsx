import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAskForWebJob, useAuth, useHouse, useHouseholdStatus, useTodos, useWebJobPlan, type JobQuestion, type Todo } from '@meals_client/core';
import { FormScreen } from '../../components/hestia/Form';
import { HelpTopBar, helpStyles } from '../../components/hestia/Help';
import { FlameMark } from '../../components/hestia/icons';
import { answerLine, firstAnswer, isUnreadable, type JobAnswer } from '../../components/todos/jobAnswers';
import { JobQuestionInput } from '../../components/todos/JobQuestionInput';
import { HText } from '../../components/hestia/Text';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hestia } from '../../theme/hestia';

/**
 * What Hestia must do on the web for a todo (?id=). Hestia writes the job from what it knows of the household. The member
 * approves the words, and Hestia's browser gets no others.
 */
export default function WebJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: todos, isLoading } = useTodos();
  const todo = todos?.find((candidate) => candidate.id === id);
  if (isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  if (!todo) return <HText style={{ margin: hestia.gutter }}>This todo is gone.</HText>;
  return <PlannedWebJob todo={todo} />;
}

function PlannedWebJob({ todo }: { todo: Todo }) {
  const { data: plan, isError } = useWebJobPlan(todo.id);
  const details = useMembersDetails();
  const [writesAlone, setWritesAlone] = useState(false);

  if (!writesAlone && plan?.state === 'READY') return <WebJobForm todo={todo} firstBrief={plan.brief ?? ''} questions={plan.questions} />;
  const isPreparing = !writesAlone && !isError && plan?.state !== 'FAILED';
  if (isPreparing) return <Preparing onWriteAlone={() => setWritesAlone(true)} />;
  if (details === undefined) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  return <WebJobForm todo={todo} firstBrief={ownBrief(todo, details)} questions={[]} />;
}

const ownBrief = (todo: Todo, details: string) =>
  [[todo.title, todo.notes].filter(Boolean).join('\n'), details && `Details for forms:\n${details}`].filter(Boolean).join('\n\n');

/** What Hestia knows that a website's form often asks for, or undefined while it loads. */
function useMembersDetails(): string | undefined {
  const { user, loading } = useAuth();
  const house = useHouse();
  const household = useHouseholdStatus(true);
  if (loading || house.isLoading || household.isLoading) return undefined;
  return [user?.name, household.data?.email, house.data?.address, house.data?.postcode].filter(Boolean).join('\n');
}

function Preparing({ onWriteAlone }: { onWriteAlone: () => void }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={helpStyles.screen}>
      <View style={helpStyles.content}>
        <HelpTopBar backLabel="Back" fallback="/todos" saved={false} />
        <View style={styles.preparing}>
          <FlameMark size={28} />
          <HText accessibilityLiveRegion="polite" style={styles.preparingTitle}>Working out what this needs…</HText>
          <HText style={styles.hint}>Hestia is checking what it already knows, so you don’t have to type it. This can take a minute.</HText>
        </View>
        <Button label="Write it myself" variant="secondary" onPress={onWriteAlone} />
      </View>
    </SafeAreaView>
  );
}

function WebJobForm({ todo, firstBrief, questions }: { todo: Todo; firstBrief: string; questions: JobQuestion[] }) {
  const router = useRouter();
  const ask = useAskForWebJob();
  const [brief, setBrief] = useState(firstBrief);
  const [answers, setAnswers] = useState<JobAnswer[]>(() => questions.map(firstAnswer));
  const [error, setError] = useState<string | null>(null);

  const onAsk = async () => {
    if (!brief.trim()) return setError('Say what Hestia should do.');
    const unread = questions.find((question, index) => isUnreadable(question, answers[index]));
    if (unread) return setError(`Hestia can’t read your answer to “${unread.text}”`);
    const words = [brief.trim(), ...questions.map((question, index) => answerLine(question, answers[index]))].join('\n');
    if (words.length > LONGEST_JOB) return setError('That’s more than Hestia can take. Please make it shorter.');
    setError(null);
    try {
      await ask.mutateAsync({ todoId: todo.id, brief: words });
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/todos/[id]', params: { id: todo.id } });
    } catch {
      setError('Hestia couldn’t start. Please try again.');
    }
  };

  return (
    <FormScreen backLabel="Back" backHref="/todos" title="Do it for me" onSave={onAsk} saveLabel="Start" saving={ask.isPending} error={error}>
      {questions.map((question, index) => (
        <JobQuestionInput
          key={question.text} question={question} answer={answers[index]}
          onChange={(answer) => {
            setError(null);
            setAnswers((given) => given.map((old, at) => (at === index ? answer : old)));
          }}
        />
      ))}
      <TextField label="What Hestia will do" value={brief} onChangeText={setBrief} multiline maxLength={1500} style={styles.brief} />
      <HText style={styles.hint}>This is all Hestia’s browser will know. Change anything, or take out what you don’t want to share.</HText>
      <HText style={styles.hint}>You’ll sign in, pay and confirm yourself.</HText>
    </FormScreen>
  );
}

/** The server takes no more. */
const LONGEST_JOB = 2000;

const styles = StyleSheet.create({
  brief: { minHeight: 200 },
  hint: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  preparing: { gap: 10, paddingVertical: 24 },
  preparingTitle: { fontFamily: hestia.fonts.semiBold, fontSize: 20, lineHeight: 26 },
});
