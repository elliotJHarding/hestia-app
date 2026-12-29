import { useImperativeHandle, useRef, type Ref } from 'react';
import { WebView } from 'react-native-webview';
import { useMealsApi } from '@meals_client/core';
import { viewerHtml, type AppMessage, type Field, type MemberAnswer, type Pairing, type Turn } from '@meals_client/live';
import { apiBaseUrl } from '../../platform/config';

export interface LivePageHandle {
  /** What the member typed or approved. It goes to the runner, encrypted, as soon as the connection is there. */
  answer: (message: MemberAnswer) => void;
}

/** Hestia's browser page, live. `look`: small in the chat, where the member does not touch the page itself. */
export function LivePage({ jobId, pairing, turn, look = false, onField, onEnded, onStop, ref }: {
  jobId: string; pairing: Pairing; turn: Turn; look?: boolean;
  onField?: (field: Field | null) => void; onEnded: () => void; onStop?: () => void; ref?: Ref<LivePageHandle>;
}) {
  const { webJobsApi } = useMealsApi();
  const viewer = useRef<WebView>(null);
  const call = (name: string, ...given: unknown[]) =>
    viewer.current?.injectJavaScript(`hestia.${name}(${given.map((value) => JSON.stringify(value)).join(',')}); true;`);
  useImperativeHandle(ref, () => ({ answer: (message) => call('answer', message) }));

  const connect = () => webJobsApi.liveUrl(jobId).then((url) => call('connect', url), () => call('retryLater'));

  const onMessage = (message: AppMessage) => {
    switch (message.type) {
      case 'loaded': return call('start', pairing, turn, look);
      case 'needs_connection': return void connect();
      case 'field': return onField?.(message.field);
      case 'stop': return onStop?.();
      case 'ended': return onEnded();
    }
  };

  return (
    <WebView
      ref={viewer}
      // The server's own address: a page with no address cannot open the live connection.
      source={{ html: viewerHtml, baseUrl: `${new URL(apiBaseUrl()).origin}/` }}
      onMessage={({ nativeEvent }) => onMessage(JSON.parse(nativeEvent.data))}
      overScrollMode="never"
      bounces={false}
      incognito
    />
  );
}
