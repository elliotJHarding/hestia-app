import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useCorrectPreference, usePreferences, useRemovePreference, type Preference } from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { HText } from '../../components/hestia/Text';
import { messageOf } from '../../components/profile/messageOf';
import { TextButton } from '../../components/questions/AnswerForm';
import { Button, TextField } from '../../components/ui';
import { hestia } from '../../theme/hestia';

/** One thing that Hestia knows. A member can put it right, or make Hestia forget it. */
export default function PreferenceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: preferences, isLoading } = usePreferences();
  const preference = preferences?.find((candidate) => candidate.id === id);
  return (
    <DetailScreen title="What Hestia knows" home="/preferences">
      {preference ? <EditPreference preference={preference} /> : null}
      {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
      {!preference && !isLoading ? <HText>This one is gone.</HText> : null}
    </DetailScreen>
  );
}

function EditPreference({ preference }: { preference: Preference }) {
  const router = useRouter();
  const [text, setText] = useState(preference.text);
  const correct = useCorrectPreference();
  const remove = useRemovePreference();
  const busy = correct.isPending || remove.isPending;
  const error = correct.error ?? remove.error;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/preferences'));
  const canSave = !busy && text.trim().length > 0 && text.trim() !== preference.text;
  const save = () => {
    if (canSave) correct.mutate({ id: preference.id, text: text.trim() }, { onSuccess: goBack });
  };
  return (
    <View style={styles.form}>
      <TextField label="Hestia remembers" accessibilityLabel="Hestia remembers" maxLength={200} value={text}
        onChangeText={setText} onSubmitEditing={save} returnKeyType="done" />
      <HText style={styles.quiet}>{preference.member ? `${preference.basis} · Only you see this` : preference.basis}</HText>
      <Button label="Save" onPress={save} loading={correct.isPending} disabled={!canSave} />
      <TextButton muted label="Forget this" onPress={() => !busy && remove.mutate(preference.id, { onSuccess: goBack })} />
      {error ? <HText accessibilityRole="alert" style={styles.error}>{messageOf(error, 'That did not save. Try again.')}</HText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  quiet: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  error: { fontSize: 13, color: hestia.colors.problem },
});
