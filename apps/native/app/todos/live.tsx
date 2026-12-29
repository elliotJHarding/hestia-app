import { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStopWebJob, useWebJobs } from '@meals_client/core';
import { openTurn } from '@meals_client/live';
import { HText } from '../../components/hestia/Text';
import { LiveView } from '../../components/live/LiveView';
import { PayOnPhone } from '../../components/live/PayOnPhone';
import { Button } from '../../components/ui/Button';
import { useRunnerPairing } from '../../platform/runnerPairing';
import { hestia } from '../../theme/hestia';

/** Hestia's browser, large (?id= of the job): the member's turn, or a look while Hestia works. It slides over the chat, and closes by itself at the end. */
export default function LiveScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data } = useWebJobs();
  const { data: pairing } = useRunnerPairing();
  const stop = useStopWebJob();
  const job = data?.jobs.find((candidate) => candidate.id === id);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/todos'));

  const request = job?.turn ?? job?.watch;
  const [usesHestias, setUsesHestias] = useState(false);
  const isOver = !!data && !request;
  useEffect(() => { if (isOver) leave(); }, [isOver]);

  if (!job || !request || !pairing) return null;
  // The runner signs each turn, so hestia-server cannot send this phone to another page.
  const turn = openTurn(request, pairing);
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
      <Stack.Screen options={{ animation: 'slide_from_bottom' }} />
      <Pressable accessibilityRole="button" hitSlop={10} onPress={leave} style={styles.close}><HText style={styles.closeLabel}>Back to the chat</HText></Pressable>
      {turn?.pays && !usesHestias ? (
        <PayOnPhone jobId={job.id} pairing={pairing} turn={turn} onUseHestias={() => setUsesHestias(true)} onEnd={leave} />
      ) : turn ? (
        <LiveView
          key={turn.id} jobId={job.id} pairing={pairing} turn={turn}
          caption={turn.watch ? job.steps.at(-1)?.text ?? 'Opening the browser…' : turn.reason}
          // A look ends for the member's turn too, and then this screen shows that.
          onEnd={turn.watch ? () => {} : leave}
          onStop={() => stop.mutate(job.id, { onSuccess: leave })} />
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
  screen: { flex: 1, gap: 4, backgroundColor: hestia.colors.paper },
  close: { alignSelf: 'flex-end', paddingHorizontal: hestia.gutter, paddingTop: 10 },
  closeLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberInk },
  words: { padding: hestia.gutter, fontSize: 16, lineHeight: 24 },
});
