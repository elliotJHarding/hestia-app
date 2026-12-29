import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useAskForWebJob, useTodos, type Todo } from '@meals_client/core';
import { FormScreen } from '../../components/hestia/Form';
import { HText } from '../../components/hestia/Text';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** What Hestia must do on the web for a todo (?id=). The member approves these words, and Hestia's browser gets no others. */
export default function WebJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: todos, isLoading } = useTodos();
  const todo = todos?.find((candidate) => candidate.id === id);
  if (isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  if (!todo) return <HText style={{ margin: hestia.gutter }}>This todo is gone.</HText>;
  return <WebJobForm todo={todo} />;
}

function WebJobForm({ todo }: { todo: Todo }) {
  const router = useRouter();
  const ask = useAskForWebJob();
  const [brief, setBrief] = useState([todo.title, todo.notes].filter(Boolean).join('\n'));
  const [error, setError] = useState<string | null>(null);

  const onAsk = async () => {
    if (!brief.trim()) return setError('Say what Hestia should do.');
    setError(null);
    try {
      await ask.mutateAsync({ todoId: todo.id, brief: brief.trim() });
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/todos/[id]', params: { id: todo.id } });
    } catch {
      setError('Hestia couldn’t start. Please try again.');
    }
  };

  return (
    <FormScreen backLabel="Back" backHref="/todos" title="Do it for me" onSave={onAsk} saveLabel="Start" saving={ask.isPending} error={error}>
      <TextField label="What to do" value={brief} onChangeText={setBrief} multiline maxLength={2000} />
      <HText style={styles.hint}>
        This is all Hestia’s browser will know. Add the company, dates that suit you, your price limit and any details a form will ask for.
      </HText>
      <HText style={styles.hint}>You’ll sign in, pay and confirm yourself.</HText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ hint: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted } });
