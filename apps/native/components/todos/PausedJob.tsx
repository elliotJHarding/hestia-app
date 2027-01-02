import { StyleSheet, View } from 'react-native';
import { useCarryOnWebJob, useStopWebJob, type WebJob } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Button } from '../ui/Button';
import { Link } from '../ui/Link';
import { rememberApproval } from './approvedJobs';

/** The member was away when Hestia needed them. Hestia kept what they said, and they carry on when they like. */
export function PausedJob({ job }: { job: WebJob }) {
  const carryOn = useCarryOnWebJob();
  const drop = useStopWebJob();
  return (
    <View style={styles.card}>
      <HText style={styles.title}>Ready when you are</HText>
      {job.result ? <HText selectable style={styles.words}>{job.result}</HText> : null}
      {carryOn.isError || drop.isError ? <HText accessibilityLiveRegion="polite" style={styles.error}>That didn’t work. Please try again.</HText> : null}
      <Button label="Carry on" loading={carryOn.isPending} onPress={() => carryOn.mutate(job.id, { onSuccess: () => rememberApproval(job.id, job.brief) })} />
      <Link label="Forget it" onPress={() => drop.mutate(job.id)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14, padding: 14, backgroundColor: hestia.colors.surface,
    borderWidth: 1, borderColor: hestia.colors.rule, borderRadius: hestia.radius.card,
  },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 22 },
  words: { fontSize: 15, lineHeight: 22 },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.problem },
});
