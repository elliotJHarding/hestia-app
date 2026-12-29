import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStopWebJob, useWebJobs } from '@meals_client/core';
import { openTurn } from '@meals_client/live';
import { HText } from '../../components/hestia/Text';
import { LiveView } from '../../components/live/LiveView';
import { Button } from '../../components/ui/Button';
import { useRunnerPairing } from '../../platform/runnerPairing';
import { hestia } from '../../theme/hestia';

/** The member's turn in Hestia's browser (?id= of the job). It closes by itself when the turn is over. */
export default function LiveScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data } = useWebJobs();
  const { data: pairing } = useRunnerPairing();
  const stop = useStopWebJob();
  const job = data?.jobs.find((candidate) => candidate.id === id);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/todos'));

  const isOver = !!data && !job?.turn;
  useEffect(() => { if (isOver) leave(); }, [isOver]);

  if (!job?.turn || !pairing) return null;
  // The runner signs each turn, so hestia-server cannot send this phone to another page.
  const turn = openTurn(job.turn, pairing);
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
      {turn ? (
        <LiveView key={turn.id} jobId={job.id} pairing={pairing} turn={turn} onEnd={leave} onStop={() => stop.mutate(job.id, { onSuccess: leave })} />
      ) : (
        <>
          <HText style={styles.words}>This phone can’t open the page. It may have timed out, or this phone may need pairing again.</HText>
          <Button label="Pair this phone" onPress={() => router.replace('/household/browser')} />
          <Button label="Back" variant="secondary" onPress={leave} />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 14, backgroundColor: hestia.colors.paper },
  words: { padding: hestia.gutter, fontSize: 16, lineHeight: 24 },
});
