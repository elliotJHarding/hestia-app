import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useConfirmFact, useFacts, useRemoveFact, type HouseholdFact } from '@meals_client/core';
import { DetailScreen } from '../../../components/hestia/DetailScreen';
import { HText } from '../../../components/hestia/Text';
import { messageOf } from '../../../components/profile/messageOf';
import { TextButton } from '../../../components/questions/AnswerForm';
import { Button, TextField } from '../../../components/ui';
import { hestia } from '../../../theme/hestia';

/** One detail that Hestia uses in forms. A member says that it is right, corrects it, or makes Hestia forget it. */
export default function FactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: facts, isLoading } = useFacts();
  const fact = facts?.find((candidate) => candidate.id === id);
  return (
    <DetailScreen title={fact?.about ?? 'Memory'} home="/preferences">
      {fact ? <CheckFact fact={fact} /> : null}
      {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
      {!fact && !isLoading ? <HText>No longer available.</HText> : null}
    </DetailScreen>
  );
}

function CheckFact({ fact }: { fact: HouseholdFact }) {
  const router = useRouter();
  const [value, setValue] = useState(fact.value);
  const confirm = useConfirmFact();
  const remove = useRemoveFact();
  const error = confirm.error ?? remove.error;
  const isSame = value.trim() === fact.value;
  const canSave = !confirm.isPending && !remove.isPending && value.trim().length > 0 && !(isSame && fact.confirmed);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/preferences'));
  const save = () => {
    if (canSave) confirm.mutate({ id: fact.id, value: value.trim() }, { onSuccess: goBack });
  };
  return (
    <View style={styles.form}>
      <TextField label={fact.name} accessibilityLabel={fact.name} maxLength={200} value={value}
        onChangeText={setValue} onSubmitEditing={save} returnKeyType="done" />
      <HText style={styles.quiet}>{fact.isPrivate ? `${fact.source} · Only visible to you` : fact.source}</HText>
      <Button label={isSame ? 'That’s right' : 'Save'} onPress={save} loading={confirm.isPending} disabled={!canSave} />
      <TextButton muted label="Forget" onPress={() => !remove.isPending && remove.mutate(fact.id, { onSuccess: goBack })} />
      {error ? <HText accessibilityRole="alert" style={styles.error}>{messageOf(error, 'Couldn’t save. Please try again.')}</HText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  quiet: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  error: { fontSize: 13, color: hestia.colors.problem },
});
