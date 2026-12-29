import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAnswerFollowUp, useEndFollowUp, useFollowUps, type FollowUp } from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { HText } from '../../components/hestia/Text';
import { messageOf } from '../../components/profile/messageOf';
import { TextButton } from '../../components/questions/AnswerForm';
import { standingOf } from '../../components/review/followUps';
import { Button, TextField } from '../../components/ui';
import { hestia } from '../../theme/hestia';

/** Why Hestia comes back to something. A member can tell Hestia what it needs to know, or stop it. */
export default function FollowUpScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: followUps, isLoading } = useFollowUps();
  const followUp = followUps?.find((candidate) => candidate.id === id);

  if (!followUp) {
    return (
      <DetailScreen title="On Hestia's mind" home="/follow-ups">
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : <HText>This one is gone.</HText>}
      </DetailScreen>
    );
  }
  return (
    <DetailScreen title={followUp.question} home="/follow-ups">
      <View style={styles.facts}>
        <HText style={styles.standing}>{standingOf(followUp)}</HText>
        <HText selectable style={styles.text}>{followUp.result ?? followUp.basis}</HText>
      </View>
      {followUp.status === 'OPEN' ? <TellHestia followUp={followUp} /> : null}
    </DetailScreen>
  );
}

function TellHestia({ followUp }: { followUp: FollowUp }) {
  const [words, setWords] = useState('');
  const answer = useAnswerFollowUp();
  const end = useEndFollowUp();
  const busy = answer.isPending || end.isPending;
  const error = answer.error ?? end.error;
  const send = () => {
    if (words.trim() && !busy) answer.mutate({ id: followUp.id, answer: words.trim() });
  };
  return (
    <View style={styles.form}>
      <TextField label="Tell Hestia what you know" accessibilityLabel="Tell Hestia what you know" maxLength={2000}
        value={words} onChangeText={setWords} onSubmitEditing={send} returnKeyType="send" />
      <Button label="Send" onPress={send} loading={answer.isPending} disabled={busy || !words.trim()} />
      <TextButton muted label="Stop this" onPress={() => !busy && end.mutate(followUp.id)} />
      {error ? <HText accessibilityRole="alert" style={styles.error}>{messageOf(error, 'That did not save. Try again.')}</HText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { gap: 6 },
  standing: { fontSize: 14, color: hestia.colors.muted },
  text: { fontSize: 15, lineHeight: 21 },
  form: { gap: 10 },
  error: { fontSize: 13, color: hestia.colors.problem },
});
