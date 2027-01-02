import { StyleSheet, View } from 'react-native';
import { isWebJobActive, useApproveWebJob, useStopWebJob, type WebJob } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { rememberApproval } from '../todos/approvedJobs';
import { readBrief, sharedLine } from '../todos/jobBrief';
import { SharedDetails } from '../todos/JobProposal';
import { PausedJob } from '../todos/PausedJob';
import { ActiveJob } from '../todos/TodoJob';
import { Button } from '../ui/Button';
import { Link } from '../ui/Link';
import { HText } from './Text';

/** What Hestia's browser does for a chat now, or offers to do. What it found is a message in the chat. */
export function ChatJob({ job }: { job: WebJob | undefined }) {
  if (job?.status === 'OFFERED') return <OfferedJob job={job} />;
  if (job?.status === 'PAUSED') return <PausedJob job={job} />;
  return job && isWebJobActive(job) ? <ActiveJob job={job} /> : null;
}

/** Hestia's words for the job. To change them, the member says so in the chat, and Hestia offers it again. */
function OfferedJob({ job }: { job: WebJob }) {
  const approve = useApproveWebJob();
  const turnDown = useStopWebJob();
  const read = readBrief(job.brief);
  const goAhead = () => approve.mutate(job.id, {
    onSuccess: () => { if (!job.lookUp) rememberApproval(job.id, job.brief); },
  });
  return (
    <View style={styles.card}>
      <HText style={styles.task}>{read.task}</HText>
      <SharedDetails line={sharedLine(read)} details={read.details} />
      {approve.isError || turnDown.isError ? <HText accessibilityLiveRegion="polite" style={styles.error}>That didn’t work. Please try again.</HText> : null}
      <Button label={job.lookUp ? 'Look this up' : 'Go ahead'} onPress={goAhead} loading={approve.isPending} />
      <HText style={styles.quiet}>
        {job.lookUp ? 'I read your mail in this chat, so I’m checking before I go online.' : 'I’ll check with you before I book or send anything. You pay yourself.'}
      </HText>
      <Link label="Not now" onPress={() => turnDown.mutate(job.id)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14, padding: 14, backgroundColor: hestia.colors.surface,
    borderWidth: 1, borderColor: hestia.colors.rule, borderRadius: hestia.radius.card,
  },
  task: { fontSize: 16, lineHeight: 23 },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.problem },
});
