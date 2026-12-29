import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Field, MemberAnswer, Pairing, Turn } from '@meals_client/live';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { LivePage, type LivePageHandle } from './LivePage';
import { LOGIN_FIELDS, SiteForm } from './SiteForm';

/** The whole page, which the member uses. The app shows the forms, so that the password manager can fill them. */
export function LiveView({ jobId, pairing, turn, caption, onEnd, onStop }: {
  jobId: string; pairing: Pairing; turn: Turn; caption: string; onEnd: () => void; onStop: () => void;
}) {
  const page = useRef<LivePageHandle>(null);
  const [field, setField] = useState<Field | null>(null);
  const answer = (message: MemberAnswer) => {
    page.current?.answer(message);
    setField(null);
  };

  return (
    <View style={styles.screen}>
      <HText style={styles.reason}>{caption}</HText>
      <LivePage ref={page} jobId={jobId} pairing={pairing} turn={turn} onField={setField} onEnded={onEnd} onStop={onStop} />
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
        fields={LOGIN_FIELDS}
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
