import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useMealsApi } from '@meals_client/core';
import { viewerHtml, type AppMessage, type Field, type MemberAnswer, type Pairing, type Turn } from '@meals_client/live';
import { apiBaseUrl } from '../../platform/config';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { SiteForm } from './SiteForm';

/** Hestia's browser page, live. The viewer page draws it. The app shows the forms, so that the password manager can fill them. */
export function LiveView({ jobId, pairing, turn, caption, onEnd, onStop }: {
  jobId: string; pairing: Pairing; turn: Turn; caption: string; onEnd: () => void; onStop: () => void;
}) {
  const { webJobsApi } = useMealsApi();
  const viewer = useRef<WebView>(null);
  const [field, setField] = useState<Field | null>(null);
  const call = (name: string, ...given: unknown[]) =>
    viewer.current?.injectJavaScript(`hestia.${name}(${given.map((value) => JSON.stringify(value)).join(',')}); true;`);

  const connect = () => webJobsApi.liveUrl(jobId).then((url) => call('connect', url), () => call('retryLater'));

  const onMessage = (message: AppMessage) => {
    switch (message.type) {
      case 'loaded': return call('start', pairing, turn);
      case 'needs_connection': return void connect();
      case 'field': return setField(message.field);
      case 'stop': return onStop();
      case 'ended': return onEnd();
    }
  };
  const answer = (message: MemberAnswer) => {
    call('answer', message);
    setField(null);
  };

  return (
    <View style={styles.screen}>
      <HText style={styles.reason}>{caption}</HText>
      <WebView
        ref={viewer}
        // The server's own address: a page with no address cannot open the live connection.
        source={{ html: viewerHtml, baseUrl: `${new URL(apiBaseUrl()).origin}/` }}
        onMessage={({ nativeEvent }) => onMessage(JSON.parse(nativeEvent.data))}
        overScrollMode="never"
        bounces={false}
        incognito
      />
      {field ? (
        <KeyboardAvoidingView behavior="padding" style={styles.sheet}>
          <HText style={styles.site}>{new URL(field.origin).host}</HText>
          <FieldForm field={field} answer={answer} />
          <Pressable accessibilityRole="button" onPress={() => setField(null)} style={styles.close}><HText>Close</HText></Pressable>
        </KeyboardAvoidingView>
      ) : null}
    </View>
  );
}

function FieldForm({ field, answer }: { field: Field; answer: (message: MemberAnswer) => void }) {
  if (field.kind === 'choice') {
    return (
      <ScrollView style={styles.choices}>
        {field.options?.map((option, index) => (
          <Pressable key={index} accessibilityRole="button" onPress={() => answer({ type: 'choose', index })} style={styles.choice}>
            <HText>{option}</HText>
          </Pressable>
        ))}
      </ScrollView>
    );
  }
  if (field.kind === 'login') {
    return (
      <SiteForm
        origin={field.origin}
        fields={[
          { name: 'username', label: 'Email or username', type: 'text', autocomplete: 'username' },
          { name: 'password', label: 'Password', type: 'password', autocomplete: 'current-password' },
        ]}
        onSubmit={({ username, password }) => answer({ type: 'login', origin: field.origin, username, password })}
      />
    );
  }
  return (
    <SiteForm
      origin={field.origin}
      fields={[{ name: 'value', label: field.label || 'Text', type: field.type ?? 'text', autocomplete: field.autocomplete ?? '' }]}
      onSubmit={({ value }) => answer({ type: 'text', value, secret: field.secret === true })}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  reason: { paddingHorizontal: 16, paddingVertical: 10, fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16,
    backgroundColor: hestia.colors.paper, borderTopWidth: 1, borderColor: hestia.colors.field,
  },
  site: { marginBottom: 10, fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  choices: { maxHeight: 280 },
  choice: { minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderColor: hestia.colors.rule },
  close: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
