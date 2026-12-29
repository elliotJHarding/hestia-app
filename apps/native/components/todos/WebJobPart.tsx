import { useRouter } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { isWebJobActive, useStopWebJob, useWebJobs, type Todo, type WebJob } from '@meals_client/core';
import { useRunnerPairing } from '../../platform/runnerPairing';
import { hestia } from '../../theme/hestia';
import { FlameMark } from '../hestia/icons';
import { Card, LinkRow } from '../hestia/Row';
import { HText } from '../hestia/Text';
import { Button } from '../ui/Button';

/** Hestia does the todo in its own browser: the way to ask, what it does now, the member's turn, and the result. */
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
  if (isWebJobActive(job)) return <ActiveJob job={job} />;
  return (
    <Card label="Hestia’s browser">
      <View style={styles.result}>
        <HText style={styles.title}>{job.status === 'DONE' ? 'Hestia did this' : 'Hestia couldn’t do this'}</HText>
        {job.result ? <HText selectable style={styles.words}>{job.result}</HText> : null}
      </View>
      {data?.available && open ? ask(job.status === 'DONE' ? 'Do something more' : 'Try again') : null}
    </Card>
  );
}

function ActiveJob({ job }: { job: WebJob }) {
  const stop = useStopWebJob();
  return (
    <Card label="Hestia’s browser">
      <View style={styles.result}>
        <View style={styles.line}>
          <FlameMark size={18} />
          <HText accessibilityLiveRegion="polite" style={styles.title}>
            {job.status === 'NEEDS_MEMBER' ? 'Hestia needs you' : 'Hestia is on it'}
          </HText>
        </View>
        {job.status === 'NEEDS_MEMBER' ? <MembersTurn job={job} /> : null}
        {job.status === 'WAITING' ? <HText style={styles.words}>Waiting for Hestia’s browser.</HText> : null}
      </View>
      <LinkRow label={stop.isPending ? 'Stopping…' : 'Stop'} onPress={() => stop.mutate(job.id)} />
    </Card>
  );
}

function MembersTurn({ job }: { job: WebJob }) {
  const router = useRouter();
  const { data: pairing } = useRunnerPairing();
  if (!job.turn) return <HText style={styles.words}>{`Hestia is waiting for ${job.askedBy}.`}</HText>;
  if (Platform.OS === 'web') return <HText style={styles.words}>Open Hestia on your phone to carry on.</HText>;
  if (pairing === undefined) return null;
  if (!pairing) return <Button label="Pair this phone" onPress={() => router.push('/household/browser')} />;
  return <Button label="Carry on" onPress={() => router.push({ pathname: '/todos/live', params: { id: job.id } })} />;
}

const styles = StyleSheet.create({
  result: { gap: 10, padding: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  words: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
});
