import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { HANDOVER_ID, handoverHtml, readCookie, refillScript, siteOf, writeCookie, type Cookie, type MemberAnswer, type PageState, type Turn } from '@meals_client/live';
import siteCookies from '../../modules/site-cookies';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Button } from '../ui/Button';

const SLIDES_MS = 220;
/** A page that hangs does not answer. The member can then tap again. */
const PAGE_ANSWERS_MS = 5_000;
const LONGEST_TEXT = 4_000;

/** After each page: the handover page itself is not the one to show. */
const SAY_LOADED = `if (!document.getElementById('${HANDOVER_ID}')) window.ReactNativeWebView.postMessage('{"type":"loaded"}'); true;`;
const SAY_WHAT_IT_SHOWS = `(function () {
  var local = [];
  try { local = Object.entries(localStorage); } catch (e) {}
  window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'shows', text: document.body.innerText.slice(0, ${LONGEST_TEXT}), local: local }));
})(); true;`;

/**
 * The site's real page, in this phone's own browser, with the session from Hestia's browser. It is fast, and Google Pay
 * works in it. It loads out of view, so that it is there at once when the member opens it.
 */
export function RealPage({ turn, state, isOpen, onLoaded, onFailed, onHide, onDone }: {
  turn: Turn; state: PageState; isOpen: boolean;
  onLoaded: () => void; onFailed: () => void;
  /** The member went back to the chat, and is not finished. The page stays as it is. */
  onHide: () => void;
  onDone: (answer: MemberAnswer) => void;
}) {
  const page = useRef<WebView>(null);
  const isFilled = useRef(false);
  const [hasCookies, setHasCookies] = useState(false);
  const [address, setAddress] = useState(state.url);
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    // The next site, and the next job, find nothing of this one.
    void siteCookies.clear()
      .then(() => siteCookies.write(state.cookies.map(writeCookie)))
      .then(() => setHasCookies(true), onFailed);
    return () => void siteCookies.clear();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { onHide(); return true; });
    return () => back.remove();
  }, [isOpen, onHide]);

  useEffect(() => {
    if (!isFinishing) return;
    const timer = setTimeout(() => setIsFinishing(false), PAGE_ANSWERS_MS);
    return () => clearTimeout(timer);
  }, [isFinishing]);

  const receive = async (url: string, data: string) => {
    const message = JSON.parse(data);
    if (message.type === 'loaded') {
      if (!isFilled.current) page.current?.injectJavaScript(refillScript(state));
      isFilled.current = true;
      return onLoaded();
    }
    // The page can send messages of its own, so only the answer to the member's tap counts.
    if (!isFinishing || message.type !== 'shows') return;
    setIsFinishing(false);
    onDone({ type: 'page_done', url, text: String(message.text), local: message.local, cookies: await cookiesOf(turn, [state.url, url]) });
  };

  return (
    <Slide isOpen={isOpen}>
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
        <View style={styles.header}>
          <HText numberOfLines={2} style={styles.reason}>{turn.reason}</HText>
          <HText style={styles.site}>{hostOf(address)}</HText>
        </View>
        <View style={styles.page}>
          {hasCookies ? (
            <WebView
              ref={page}
              source={{ html: handoverHtml(state), baseUrl: `${new URL(state.url).origin}/` }}
              injectedJavaScript={SAY_LOADED}
              onNavigationStateChange={({ url }) => { if (/^https?:/.test(url)) setAddress(url); }}
              onMessage={({ nativeEvent }) => void receive(nativeEvent.url, nativeEvent.data)}
              onError={onFailed}
              paymentRequestEnabled
              setSupportMultipleWindows={false}
              cacheEnabled={false}
            />
          ) : null}
        </View>
        <View style={styles.actions}>
          <Button label="Done" loading={isFinishing} onPress={() => { setIsFinishing(true); page.current?.injectJavaScript(SAY_WHAT_IT_SHOWS); }} />
        </View>
      </SafeAreaView>
    </Slide>
  );
}

/** Of the turn's site only. The member's bank can be among the other pages that they saw. */
async function cookiesOf(turn: Turn, addresses: string[]): Promise<Cookie[]> {
  const own = [`${turn.origin}/`, ...addresses].filter((url) => siteOf(url) === siteOf(turn.origin));
  const lines = await Promise.all([...new Set(own)].map(async (url) =>
    (await siteCookies.read(url).catch(() => [])).map((line) => readCookie(line, url))));
  return lines.flat();
}

/** Out of view the page stays alive, below the screen. */
function Slide({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  const { height } = useWindowDimensions();
  const place = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(place, { toValue: isOpen ? 1 : 0, duration: SLIDES_MS, useNativeDriver: true }).start();
  }, [isOpen]);
  const translateY = place.interpolate({ inputRange: [0, 1], outputRange: [height, 0] });
  return (
    <Animated.View
      pointerEvents={isOpen ? 'auto' : 'none'}
      accessibilityElementsHidden={!isOpen}
      importantForAccessibility={isOpen ? 'yes' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, { transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}

const hostOf = (address: string) => new URL(address).host.replace(/^www\./, '');

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  header: { gap: 2, paddingHorizontal: 16, paddingVertical: 10 },
  reason: { fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  site: { fontSize: 14, color: hestia.colors.muted },
  page: { flex: 1, borderTopWidth: 1, borderColor: hestia.colors.rule },
  actions: { padding: 16, borderTopWidth: 1, borderColor: hestia.colors.rule },
});
