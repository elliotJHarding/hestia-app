import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { isWebJobActive, useWebJobs, type Todo, type WebJob } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { FlameMark } from '../hestia/icons';
import { Card, LinkRow } from '../hestia/Row';
import { HText } from '../hestia/Text';
import { Button } from '../ui/Button';
import { useTodoJob } from './TodoJob';

/** The way from a todo to its chat, where Hestia does it on a website. */
export function WebJobPart({ todo, open }: { todo: Todo; open: boolean }) {
  const router = useRouter();
  const { data } = useWebJobs();
  const job = useTodoJob(todo.id);
  const openChat = (start?: '1') => router.push({ pathname: '/todos/web-job', params: { id: todo.id, ...(start && { start }) } });

  if (job && isWebJobActive(job)) return <WorkingJob job={job} onOpen={() => openChat()} />;
  if (job) return <Card label="Hestia’s work"><LinkRow label={job.status === 'DONE' ? 'See what Hestia did' : job.status === 'PAUSED' ? 'Ready when you are. Carry on' : 'Hestia couldn’t do this. See why'} onPress={() => openChat()} /></Card>;
  return data?.available && open ? <Card label="Hestia’s work"><LinkRow label="Do it for me" onPress={() => openChat('1')} /></Card> : null;
}

function WorkingJob({ job, onOpen }: { job: WebJob; onOpen: () => void }) {
  const isMembersTurn = job.status === 'NEEDS_MEMBER' && (!!job.turn || !!job.questions?.length);
  return (
    <Card label="Hestia’s work">
      <View style={styles.part}>
        <View style={styles.line}>
          <FlameMark size={18} />
          <HText accessibilityLiveRegion="polite" style={styles.title}>{isMembersTurn ? 'Hestia has a question' : 'Hestia is on it'}</HText>
        </View>
        {job.steps.length > 0 ? <HText style={styles.words}>{job.steps.at(-1)!.text}</HText> : null}
        <Button label={isMembersTurn ? 'Answer' : 'See how it’s going'} variant={isMembersTurn ? 'primary' : 'secondary'} onPress={onOpen} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  part: { gap: 10, padding: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  words: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
});
