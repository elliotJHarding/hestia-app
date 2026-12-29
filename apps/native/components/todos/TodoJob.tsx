import { useMemo, useRef, useState } from 'react';
import { useIsFocused, useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { isWebJobActive, useStopWebJob, useTodoAction, useWebJobs, type Todo, type WebJob } from '@meals_client/core';
import { openTurn, type Pairing, type Turn } from '@meals_client/live';
import { useRunnerPairing } from '../../platform/runnerPairing';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Step, Thinking } from '../hestia/Thinking';
import { LivePage, type LivePageHandle } from '../live/LivePage';
import { Button } from '../ui/Button';
import { JobAsk } from './JobAsk';
import { JobProposal, Link } from './JobProposal';
import { isOpen } from './todos';

const LATEST_STEPS = 3;

/** The newest job of a todo. An old one that the member stopped says nothing. */
export function useTodoJob(todoId: string | null | undefined): WebJob | undefined {
  const { data } = useWebJobs();
  return data?.jobs.find((job) => job.todoId === todoId && job.status !== 'STOPPED');
}

/** Hestia does the todo on a website, inside the chat about it: the offer, the work, its questions, and the result. */
export function TodoJob({ todo, job, startsNow }: { todo: Todo; job: WebJob | undefined; startsNow: boolean }) {
  const { data } = useWebJobs();
  const [wantsJob, setWantsJob] = useState(startsNow);
  if (job && isWebJobActive(job)) return <ActiveJob job={job} />;
  const canAsk = !!data?.available && isOpen(todo);
  return (
    <>
      {job ? <EndedJob todo={todo} job={job} /> : null}
      {canAsk && wantsJob ? <JobProposal todo={todo} onStarted={() => setWantsJob(false)} /> : null}
      {canAsk && !wantsJob ? <Link label={!job ? 'Do it for me' : job.status === 'DONE' ? 'Do something more' : 'Try again'} onPress={() => setWantsJob(true)} /> : null}
    </>
  );
}

function ActiveJob({ job }: { job: WebJob }) {
  const stop = useStopWebJob();
  const { data: pairing } = useRunnerPairing();
  const request = job.turn ?? job.watch;
  // The runner signs each request, so hestia-server cannot show this phone another question or another site.
  const turn = useMemo(() => (request && pairing ? openTurn(request, pairing) : null), [request?.id, pairing]);
  return (
    <View style={styles.card}>
      <Progress job={job} />
      {turn && pairing && Platform.OS !== 'web'
        ? <OnThePage key={turn.id} job={job} turn={turn} pairing={pairing} />
        : <NoPage job={job} pairing={pairing} />}
      {stop.isError ? <HText style={styles.quiet}>That didn’t stop it. Try again.</HText> : null}
      <Link label={stop.isPending ? 'Stopping…' : 'Stop this job'} onPress={() => stop.mutate(job.id)} />
    </View>
  );
}

function Progress({ job }: { job: WebJob }) {
  const steps = job.steps.map(({ text }) => text);
  if (job.status === 'NEEDS_MEMBER') return null;
  const activity = job.status === 'WAITING' ? 'Opening the browser' : 'Working on it';
  return <Thinking steps={steps.slice(-LATEST_STEPS)} activity={activity} />;
}

/** The small page. A tap opens it large. What Hestia asks is under it. */
function OnThePage({ job, turn, pairing }: { job: WebJob; turn: Turn; pairing: Pairing }) {
  const router = useRouter();
  const { refetch } = useWebJobs();
  const page = useRef<LivePageHandle>(null);
  // The runner talks with one screen at a time, so this one lets go while the large page is open.
  const isShown = useIsFocused();
  return (
    <>
      <View style={[styles.window, !turn.watch && styles.windowWithQuestion]}>
        {isShown ? <LivePage ref={page} look jobId={job.id} pairing={pairing} turn={turn} onEnded={() => void refetch()} /> : null}
        <Pressable
          accessibilityRole="button" accessibilityLabel="Open the page" style={StyleSheet.absoluteFill}
          onPress={() => router.push({ pathname: '/todos/live', params: { id: job.id } })} />
      </View>
      {turn.watch ? null : <JobAsk jobId={job.id} turn={turn} answer={(message) => page.current?.answer(message)} />}
    </>
  );
}

function NoPage({ job, pairing }: { job: WebJob; pairing: Pairing | null | undefined }) {
  const router = useRouter();
  if (job.status !== 'NEEDS_MEMBER') return null;
  if (!job.turn) return <HText style={styles.quiet}>Waiting for {job.askedBy} to finish a step.</HText>;
  if (Platform.OS === 'web') return <HText style={styles.words}>Hestia needs you. Open this chat in the Hestia app on your phone.</HText>;
  if (pairing === undefined) return null;
  return (
    <>
      <HText style={styles.words}>
        {pairing ? 'This phone can’t open the page. It may have timed out, or this phone may need pairing again.' : 'Hestia needs you. Pair this phone with Hestia’s browser first.'}
      </HText>
      <Button label="Pair this phone" onPress={() => router.push('/household/browser')} />
    </>
  );
}

function EndedJob({ todo, job }: { todo: Todo; job: WebJob }) {
  const action = useTodoAction();
  const [showsSteps, setShowsSteps] = useState(false);
  const isDone = job.status === 'DONE';
  return (
    <View style={styles.card}>
      <HText style={styles.title}>{isDone ? 'Done' : 'I couldn’t do this'}</HText>
      {job.result ? <HText selectable style={styles.words}>{job.result}</HText> : null}
      {showsSteps ? job.steps.map(({ at, text }) => <Step key={`${at} ${text}`} text={text} />) : null}
      {job.steps.length > 0 ? <Link label={showsSteps ? 'Hide what I did' : 'See what I did'} onPress={() => setShowsSteps(!showsSteps)} /> : null}
      {isDone && isOpen(todo) ? <Button label="Mark this todo as done" onPress={() => action.mutate({ id: todo.id, action: 'done' })} loading={action.isPending} /> : null}
      {action.isError ? <HText style={styles.quiet}>That did not save. Try again.</HText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14, padding: 14, backgroundColor: hestia.colors.surface,
    borderWidth: 1, borderColor: hestia.colors.rule, borderRadius: hestia.radius.card,
  },
  window: {
    aspectRatio: 1.5, overflow: 'hidden', backgroundColor: hestia.colors.paper,
    borderWidth: 1, borderColor: hestia.colors.rule, borderRadius: hestia.radius.field,
  },
  /** The question and its button must fit on the screen too. */
  windowWithQuestion: { aspectRatio: 3 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 22 },
  words: { fontSize: 15, lineHeight: 22 },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
});
