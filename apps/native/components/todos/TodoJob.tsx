import { useEffect, useMemo, useRef, useState } from 'react';
import { useIsFocused, useRouter } from 'expo-router';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { isWebJobActive, useStopWebJob, useTodoAction, useWebJobs, type Todo, type WebJob } from '@meals_client/core';
import { openTurn, type MemberAnswer, type PageState, type Pairing, type Turn } from '@meals_client/live';
import { useRunnerPairing } from '../../platform/runnerPairing';
import { saveLogin, saveSessions, type Login } from '../../platform/siteVault';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { DoneSteps, Thinking } from '../hestia/Thinking';
import { LivePage, type LivePageHandle, type RunnerMessage } from '../live/LivePage';
import { RealPage } from '../live/RealPage';
import { Button } from '../ui/Button';
import { Overlay } from '../ui/Overlay';
import { sessionsForJob } from './approvedJobs';
import { JobAsk, useSentMark, type PageReadiness } from './JobAsk';
import { JobProposal } from './JobProposal';
import { PageQuestions } from './PageQuestions';
import { PausedJob } from './PausedJob';
import { Link } from '../ui/Link';
import { isOpen } from './todos';

const LATEST_STEPS = 3;

/** What a part needs that talks with Hestia's browser. */
interface OnThePage {
  job: WebJob;
  turn: Turn;
  pairing: Pairing;
  receive: (message: RunnerMessage) => void;
}

/** The newest job of a todo. An old one that the member stopped says nothing. */
export function useTodoJob(todoId: string | null | undefined): WebJob | undefined {
  const { data } = useWebJobs();
  return data?.jobs.find((job) => todoId && job.todoId === todoId && job.status !== 'STOPPED');
}

/** Hestia does the todo on a website, inside the chat about it: the offer, the work, its questions, and the result. */
export function TodoJob({ todo, job, startsNow }: { todo: Todo; job: WebJob | undefined; startsNow: boolean }) {
  const { data } = useWebJobs();
  const [wantsJob, setWantsJob] = useState(startsNow);
  if (job && isWebJobActive(job)) return <ActiveJob job={job} />;
  if (job?.status === 'PAUSED' && isOpen(todo)) return <PausedJob job={job} />;
  const canAsk = !!data?.available && isOpen(todo);
  return (
    <>
      {job ? <EndedJob todo={todo} job={job} /> : null}
      {canAsk && wantsJob ? <JobProposal todo={todo} onStarted={() => setWantsJob(false)} /> : null}
      {canAsk && !wantsJob ? <Link label={!job ? 'Do it for me' : job.status === 'DONE' ? 'Do something more' : 'Try again'} onPress={() => setWantsJob(true)} /> : null}
    </>
  );
}

/** Hestia works on a job now: what it does, a small picture, its questions, and a way to stop it. */
export function ActiveJob({ job }: { job: WebJob }) {
  const stop = useStopWebJob();
  const { refetch } = useWebJobs();
  const { data: pairing } = useRunnerPairing();
  // The runner talks with one screen at a time, so this one lets go while another is over it.
  const isShown = useIsFocused();
  const request = job.turn ?? job.watch;
  // The runner signs each request, so hestia-server cannot show this phone another question or another site.
  const turn = useMemo(() => (request && pairing ? openTurn(request, pairing) : null), [request?.id, pairing]);
  const receive = (message: RunnerMessage) => {
    if (message.type === 'sessions') void saveSessions(message.sessions).catch(() => {});
    if (message.type === 'ended') void refetch();
  };
  const questions = job.status === 'NEEDS_MEMBER' && !job.turn ? job.questions ?? [] : [];
  const Part = turn?.watch ? Watching : MembersTurn;
  return (
    <View style={styles.card}>
      <Progress job={job} />
      {questions.length > 0 ? <PageQuestions key={questions.map(({ text }) => text).join()} job={job} questions={questions} />
        : !turn || !pairing || Platform.OS === 'web' ? <NoPage job={job} pairing={pairing} />
        : isShown ? <Part key={turn.id} job={job} turn={turn} pairing={pairing} receive={receive} /> : null}
      {stop.isError ? <HText style={styles.quiet}>That didn’t stop it. Try again.</HText> : null}
      <Link label={stop.isPending ? 'Stopping…' : job.lookUp ? 'Stop looking' : 'Stop this job'} onPress={() => stop.mutate(job.id)} />
    </View>
  );
}

function Progress({ job }: { job: WebJob }) {
  const steps = job.steps.map(({ text }) => text);
  if (job.status === 'NEEDS_MEMBER') return null;
  const activity = job.status === 'WAITING' ? 'Opening the browser' : job.lookUp ? 'Looking this up' : 'Working on it';
  return <Thinking steps={steps.slice(-LATEST_STEPS)} activity={activity} />;
}

/** A small picture of what Hestia does. It is only to look at, so a tap on it does nothing. */
function Watching({ job, turn, pairing, receive }: OnThePage) {
  const runner = useRef<LivePageHandle>(null);
  useEffect(() => { void sessionsForJob(job.id).then((message) => runner.current?.answer(message)); }, []);
  return (
    <View pointerEvents="none" accessible accessibilityLabel="What Hestia sees now" style={styles.window}>
      <LivePage ref={runner} jobId={job.id} pairing={pairing} turn={turn} onMessage={receive} />
    </View>
  );
}

/** Hestia needs the member. The runner sends no picture now: they answer in the chat, or on the site's real page. */
function MembersTurn({ job, turn, pairing, receive }: OnThePage) {
  const runner = useRef<LivePageHandle>(null);
  const typed = useRef<Login | null>(null);
  const [state, setState] = useState<PageState | null>(null);
  const [readiness, setReadiness] = useState<PageReadiness>('loading');
  const [isOpen, setIsOpen] = useState(false);
  const [isDone, markDone] = useSentMark();
  const [attempt, setAttempt] = useState(0);
  const answer = (message: MemberAnswer) => runner.current?.answer(message);
  useEffect(() => { if (!turn.kind) answer({ type: 'take_page', saysWhenOpen: true }); }, []);

  const showPage = (isShown: boolean) => {
    setIsOpen(isShown);
    answer({ type: 'page_shown', isOpen: isShown });
  };

  const onMessage = (message: RunnerMessage) => {
    if (message.type === 'page_state') setState(message.state);
    // Only a login that worked is worth a fingerprint. The member can close that window, and then nothing is saved.
    if (message.type === 'login_worked' && typed.current && message.origin === turn.origin) void saveLogin(turn.origin, typed.current).catch(() => {});
    receive(message);
  };
  const loadAgain = () => {
    setReadiness('loading');
    setAttempt(attempt + 1);
  };

  return (
    <>
      <View style={styles.connection} pointerEvents="none">
        <LivePage ref={runner} jobId={job.id} pairing={pairing} turn={turn} onMessage={onMessage} />
      </View>
      <JobAsk
        turn={turn} answer={answer} page={{ readiness, isDone, open: () => showPage(true), loadAgain }}
        onSignIn={(login, isTyped) => {
          typed.current = isTyped ? login : null;
          answer({ type: 'sign_in', ...login });
        }} />
      {state ? (
        <Overlay>
          <RealPage
            key={attempt} turn={turn} state={state} isOpen={isOpen}
            onLoaded={() => setReadiness('ready')} onFailed={() => { setReadiness('failed'); showPage(false); }}
            onHide={() => showPage(false)}
            onDone={(message) => {
              answer(message);
              markDone();
              setIsOpen(false);
            }} />
        </Overlay>
      ) : null}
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

/** When a site does not open in the app, the runner ends its result with the address of the page. */
function readResult(result: string): { words: string; link: string | null } {
  const [, words, link] = /^([\s\S]*?)\s*Carry on here: (https?:\/\/\S+)$/.exec(result) ?? [null, result, null];
  return { words, link };
}

function EndedJob({ todo, job }: { todo: Todo; job: WebJob }) {
  const action = useTodoAction();
  const isDone = job.status === 'DONE';
  const { words, link } = readResult(job.result ?? '');
  return (
    <View style={styles.card}>
      <HText style={styles.title}>{isDone ? 'Done' : job.foundPart ? 'Here’s what I found' : 'I couldn’t do this'}</HText>
      {words ? <HText selectable style={styles.words}>{words}</HText> : null}
      {link && !isDone ? <Button label={`Carry on at ${new URL(link).host.replace(/^www\./, '')}`} onPress={() => void Linking.openURL(link)} /> : null}
      <DoneSteps steps={job.steps.map(({ text }) => text)} />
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
  /** Its web view must be on the screen to run, but there is nothing to see. */
  connection: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 22 },
  words: { fontSize: 15, lineHeight: 22 },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
});
