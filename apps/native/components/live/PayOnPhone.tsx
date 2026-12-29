import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { handoverHtml, type PageState, type Pairing, type Turn } from '@meals_client/live';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Button } from '../ui/Button';
import { LivePage, type LivePageHandle } from './LivePage';

/** The runner answers in a second. A phone that waits longer has no connection to it. */
const LONGEST_WAIT_MS = 15_000;
const TELL_PAGE = 'window.ReactNativeWebView.postMessage(JSON.stringify({ url: location.href, text: document.body.innerText })); true;';

/**
 * The real page, in this phone's own browser, with the session from Hestia's browser. It is fast, and Google Pay and the
 * phone's saved cards work in it. onUseHestias: the member goes on in Hestia's browser, for a site that does not take this.
 */
export function PayOnPhone({ jobId, pairing, turn, onUseHestias, onEnd }: {
  jobId: string; pairing: Pairing; turn: Turn; onUseHestias: () => void; onEnd: () => void;
}) {
  const runner = useRef<LivePageHandle>(null);
  const page = useRef<WebView>(null);
  const [state, setState] = useState<PageState | null>(null);
  const [address, setAddress] = useState(turn.origin);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => runner.current?.answer({ type: 'take_page' }), []);
  useEffect(() => {
    if (state) return;
    const timer = setTimeout(onUseHestias, LONGEST_WAIT_MS);
    return () => clearTimeout(timer);
  }, [state]);

  // The runner ends this screen when it hears. If it did not, the member can tap again.
  useEffect(() => {
    if (!isDone) return;
    const timer = setTimeout(() => setIsDone(false), LONGEST_WAIT_MS);
    return () => clearTimeout(timer);
  }, [isDone]);

  // The page can send messages of its own, so only the answer to the member's tap counts.
  const tellRunner = (data: string) => {
    if (!isDone) return;
    const { url, text } = JSON.parse(data);
    runner.current?.answer({ type: 'paid', url, text });
  };

  return (
    <View style={styles.screen}>
      <HText style={styles.reason}>{turn.reason}</HText>
      <HText style={styles.site}>{hostOf(address)}</HText>
      <View style={styles.page}>
        {state ? (
          <WebView
            ref={page}
            source={{ html: handoverHtml(state), baseUrl: `${new URL(state.url).origin}/` }}
            onNavigationStateChange={({ url }) => { if (url.startsWith('https://')) setAddress(url); }}
            onMessage={({ nativeEvent }) => tellRunner(nativeEvent.data)}
            paymentRequestEnabled
            setSupportMultipleWindows={false}
            incognito
          />
        ) : <ActivityIndicator color={hestia.colors.ember} style={styles.waiting} />}
      </View>
      <View style={styles.actions}>
        <Button label="I’ve paid" loading={isDone} disabled={!state} onPress={() => { setIsDone(true); page.current?.injectJavaScript(TELL_PAGE); }} />
        <Button label="Something’s wrong? Use Hestia’s browser" variant="secondary" onPress={onUseHestias} />
      </View>
      {/* The connection to the runner. The member does not need its picture here. */}
      <View style={styles.connection} pointerEvents="none">
        <LivePage
          ref={runner} look jobId={jobId} pairing={pairing} turn={turn} onEnded={onEnd}
          onPageState={(given) => (given ? setState(given) : onUseHestias())} />
      </View>
    </View>
  );
}

const hostOf = (address: string) => new URL(address).host.replace(/^www\./, '');

const styles = StyleSheet.create({
  screen: { flex: 1 },
  reason: { paddingHorizontal: 16, paddingVertical: 8, fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  site: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 14, color: hestia.colors.muted },
  page: { flex: 1, borderTopWidth: 1, borderColor: hestia.colors.rule },
  waiting: { marginTop: 48 },
  actions: { gap: 8, padding: 16, borderTopWidth: 1, borderColor: hestia.colors.rule },
  connection: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
