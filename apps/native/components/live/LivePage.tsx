import { useImperativeHandle, useRef, type Ref } from 'react';
import { WebView } from 'react-native-webview';
import { useMealsApi } from '@meals_client/core';
import { viewerHtml, type AppMessage, type MemberAnswer, type Pairing, type Turn } from '@meals_client/live';
import { apiBaseUrl } from '../../platform/config';

export interface LivePageHandle {
  /** What the member gave or approved. It goes to the runner, encrypted, as soon as the connection is there. */
  answer: (message: MemberAnswer) => void;
}

/** What the runner says. This component handles the messages about the connection itself. */
export type RunnerMessage = Exclude<AppMessage, { type: 'loaded' | 'needs_connection' }>;

/** The connection to Hestia's browser. While Hestia works, it shows a small picture of the page. */
export function LivePage({ jobId, pairing, turn, onMessage, ref }: {
  jobId: string; pairing: Pairing; turn: Turn; onMessage: (message: RunnerMessage) => void; ref?: Ref<LivePageHandle>;
}) {
  const { webJobsApi } = useMealsApi();
  const viewer = useRef<WebView>(null);
  const call = (name: string, ...given: unknown[]) =>
    viewer.current?.injectJavaScript(`hestia.${name}(${given.map((value) => JSON.stringify(value)).join(',')}); true;`);
  /** Null once the viewer page can take them itself. */
  const early = useRef<MemberAnswer[] | null>([]);
  useImperativeHandle(ref, () => ({ answer: (message) => (early.current ? early.current.push(message) : call('answer', message)) }));
  const start = () => {
    call('start', pairing, turn);
    early.current?.forEach((message) => call('answer', message));
    early.current = null;
  };

  const connect = () => webJobsApi.liveUrl(jobId).then((url) => call('connect', url), () => call('retryLater'));

  const receive = (message: AppMessage) => {
    if (message.type === 'loaded') start();
    else if (message.type === 'needs_connection') void connect();
    else onMessage(message);
  };

  return (
    <WebView
      ref={viewer}
      // The server's own address: a page with no address cannot open the live connection.
      source={{ html: viewerHtml, baseUrl: `${new URL(apiBaseUrl()).origin}/` }}
      onMessage={({ nativeEvent }) => receive(JSON.parse(nativeEvent.data))}
      overScrollMode="never"
      bounces={false}
      // Not incognito: that empties the cookies of every web view, also of the site's real page.
      cacheEnabled={false}
    />
  );
}
