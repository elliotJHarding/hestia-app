import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useAskForWebJob, useAuth, useHouse, useHouseholdStatus, useTodos, type Todo } from '@meals_client/core';
import { FormScreen } from '../../components/hestia/Form';
import { HText } from '../../components/hestia/Text';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** What Hestia must do on the web for a todo (?id=). The member approves these words, and Hestia's browser gets no others. */
export default function WebJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: todos, isLoading } = useTodos();
  const todo = todos?.find((candidate) => candidate.id === id);
  const details = useMembersDetails();
  if (isLoading || details === undefined) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  if (!todo) return <HText style={{ margin: hestia.gutter }}>This todo is gone.</HText>;
  return <WebJobForm todo={todo} knownDetails={details} />;
}

/** What Hestia knows that a website's form often asks for, or undefined while it loads. */
function useMembersDetails(): string | undefined {
  const { user, loading } = useAuth();
  const house = useHouse();
  const household = useHouseholdStatus(true);
  if (loading || house.isLoading || household.isLoading) return undefined;
  return [user?.name, household.data?.email, house.data?.address, house.data?.postcode].filter(Boolean).join('\n');
}

function WebJobForm({ todo, knownDetails }: { todo: Todo; knownDetails: string }) {
  const router = useRouter();
  const ask = useAskForWebJob();
  const [brief, setBrief] = useState([todo.title, todo.notes].filter(Boolean).join('\n'));
  const [details, setDetails] = useState(knownDetails);
  const [error, setError] = useState<string | null>(null);

  const onAsk = async () => {
    if (!brief.trim()) return setError('Say what Hestia should do.');
    setError(null);
    try {
      await ask.mutateAsync({ todoId: todo.id, brief: [brief.trim(), details.trim() && `My details, for forms:\n${details.trim()}`].filter(Boolean).join('\n\n') });
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/todos/[id]', params: { id: todo.id } });
    } catch {
      setError('Hestia couldn’t start. Please try again.');
    }
  };

  return (
    <FormScreen backLabel="Back" backHref="/todos" title="Do it for me" onSave={onAsk} saveLabel="Start" saving={ask.isPending} error={error}>
      <TextField label="What to do" value={brief} onChangeText={setBrief} multiline maxLength={1500} />
      <TextField label="Your details" value={details} onChangeText={setDetails} multiline maxLength={400} />
      <HText style={styles.hint}>
        This is all Hestia’s browser will know. Add the company, dates that suit you and your price limit. Add a phone number if they’ll need one, and take out anything you don’t want to share.
      </HText>
      <HText style={styles.hint}>You’ll sign in, pay and confirm yourself.</HText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ hint: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted } });
