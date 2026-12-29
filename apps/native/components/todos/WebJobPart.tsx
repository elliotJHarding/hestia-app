import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { isWebJobActive, useStopWebJob, useWebJobs, type Todo, type WebJob } from '@meals_client/core';
import type { Turn } from '@meals_client/live';
import { useRunnerPairing } from '../../platform/runnerPairing';
import { hestia } from '../../theme/hestia';
import { FlameMark } from '../hestia/icons';
import { Card, LinkRow } from '../hestia/Row';
import { HText } from '../hestia/Text';
import { Button } from '../ui/Button';

/** The job that Hestia does now for this todo, or undefined. */
export function useActiveWebJob(todoId: string | undefined): WebJob | undefined {
  const { data } = useWebJobs();
  return data?.jobs.find((job) => job.todoId === todoId && isWebJobActive(job));
}

/** When Hestia does not work on the todo: the way to ask, and the last result. */
export function WebJobPart({ todo, open }: { todo: Todo; open: boolean }) {
  const router = useRouter();
  const { data } = useWebJobs();
  const job = data?.jobs.find(({ todoId }) => todoId === todo.id);
  const ask = (label: string) => (
    <LinkRow label={label} onPress={() => router.push({ pathname: '/todos/web-job', params: { id: todo.id } })} />
  );

  if (!job || job.status === 'STOPPED') {
    return data?.available && open ? <Card label="Hestia’s browser">{ask('Do it for me')}</Card> : null;
  }
  return (
    <Card label="Hestia’s browser">
      <View style={styles.part}>
        <HText style={styles.title}>{job.status === 'DONE' ? 'Hestia did this' : 'Hestia couldn’t do this'}</HText>
        {job.result ? <HText selectable style={styles.words}>{job.result}</HText> : null}
        <Steps job={job} shown={0} />
      </View>
      {data?.available && open ? ask(job.status === 'DONE' ? 'Do something more' : 'Try again') : null}
    </Card>
  );
}

/** What Hestia does now, or what the member must do. It takes the place of the todo's other actions. */
export function ActiveWebJob({ job }: { job: WebJob }) {
  const stop = useStopWebJob();
  const router = useRouter();
  const { data: pairing } = useRunnerPairing();
  const isMembersTurn = job.status === 'NEEDS_MEMBER' && !!job.turn;
  const canWatch = Platform.OS !== 'web' && !!pairing && job.status === 'WORKING' && !!job.watch;
  return (
    <>
      <Card label="Hestia’s browser">
        <View style={styles.part}>
          <View style={styles.line}>
            <FlameMark size={18} />
            <HText accessibilityLiveRegion="polite" style={styles.title}>{isMembersTurn ? 'Your turn' : 'Hestia is on it'}</HText>
          </View>
          {isMembersTurn ? <MembersTurn turn={job.turn!} jobId={job.id} /> : <HText style={styles.words}>{progressOf(job)}</HText>}
          <Steps job={job} shown={isMembersTurn ? 0 : LATEST_STEPS} />
          {canWatch ? <Button label="Watch" variant="secondary" onPress={() => router.push({ pathname: '/todos/live', params: { id: job.id } })} /> : null}
        </View>
      </Card>
      <Button label="Stop this job" variant="secondary" onPress={() => stop.mutate(job.id)} loading={stop.isPending} />
    </>
  );
}

function progressOf(job: WebJob): string {
  if (job.status === 'NEEDS_MEMBER') return `Waiting for ${job.askedBy} to finish a step.`;
  if (job.status === 'WAITING') return 'Opening the browser…';
  return 'You can close the app. You’ll get a notification when it’s your turn, or when it’s done.';
}

/** What the browser did. The newest is at the bottom, as in a chat. `shown` steps show at once, and the rest on request. */
function Steps({ job, shown }: { job: WebJob; shown: number }) {
  const [all, setAll] = useState(false);
  if (job.steps.length === 0) return null;
  const steps = all ? job.steps : job.steps.slice(job.steps.length - Math.min(shown, job.steps.length));
  const hidden = job.steps.length - steps.length;
  return (
    <View style={styles.steps}>
      {hidden > 0 || all ? (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setAll(!all)}>
          <HText style={styles.more}>{all ? 'Show less' : shown === 0 ? 'See what Hestia did' : `${hidden} earlier`}</HText>
        </Pressable>
      ) : null}
      {steps.map(({ at, text }, index) => {
        const isNow = job.status === 'WORKING' && index === steps.length - 1;
        return <HText key={`${at} ${text}`} accessibilityLiveRegion={isNow ? 'polite' : 'none'} style={[styles.step, isNow && styles.now]}>{text}</HText>;
      })}
    </View>
  );
}

function MembersTurn({ turn, jobId }: { turn: NonNullable<WebJob['turn']>; jobId: string }) {
  const router = useRouter();
  const { data: pairing } = useRunnerPairing();
  // Only to read here. The live screen checks the signature before it opens the page.
  const { reason, origin }: Turn = JSON.parse(turn.body);
  const site = new URL(origin).host.replace(/^www\./, '');
  return (
    <>
      <HText style={styles.reason}>{reason}</HText>
      {Platform.OS === 'web' ? <HText style={styles.words}>Open this todo in the Hestia app on your phone.</HText> : null}
      {Platform.OS !== 'web' && pairing ? (
        <>
          <Button label={`Open ${site}`} onPress={() => router.push({ pathname: '/todos/live', params: { id: jobId } })} />
          <HText style={styles.words}>When you’ve done it, tap “Give back to Hestia” and Hestia will finish off.</HText>
        </>
      ) : null}
      {Platform.OS !== 'web' && pairing === null ? <Button label="Pair this phone" onPress={() => router.push('/household/browser')} /> : null}
    </>
  );
}

const LATEST_STEPS = 4;

const styles = StyleSheet.create({
  steps: { gap: 6 },
  step: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  now: { color: hestia.colors.ink },
  more: { fontFamily: hestia.fonts.semiBold, fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
  part: { gap: 10, padding: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  reason: { fontSize: 16, lineHeight: 23 },
  words: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
});
