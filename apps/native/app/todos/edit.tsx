import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { useSaveTodo, useTodos, type Todo } from '@meals_client/core';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { FormScreen, textOrNull } from '../../components/hestia/Form';
import { HText } from '../../components/hestia/Text';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Changes the words of a todo (?id=), and its date if the date is its own. */
export default function EditTodoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: todos, isLoading } = useTodos();
  const todo = todos?.find((candidate) => candidate.id === id);
  if (isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  if (!todo) return <HText style={{ margin: hestia.gutter }}>This todo is gone.</HText>;
  return <TodoForm todo={todo} />;
}

function TodoForm({ todo }: { todo: Todo }) {
  const router = useRouter();
  const save = useSaveTodo();
  // A todo from a rule has the date of its car, policy, house item or bill: the date changes there.
  const hasOwnDate = todo.origin !== 'RULE';
  const [title, setTitle] = useState(todo.title);
  const [due, setDue] = useState(toFormDate(todo.dueOn));
  const [notes, setNotes] = useState(todo.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const onSave = async () => {
    const dueOn = fromFormDate(due);
    if (!title.trim()) return setError('Say what to do, for example Book an eye test.');
    if (dueOn === undefined) return setError('Type the date as day/month/year, for example 31/03/2027.');
    setError(null);
    try {
      const { kind, amount, vehicleId, policyId, houseItemId, billId, tripId } = todo;
      await save.mutateAsync({
        id: todo.id,
        input: { title: title.trim(), notes: textOrNull(notes), dueOn, kind, amount, vehicleId, policyId, houseItemId, billId, tripId },
      });
      if (router.canGoBack()) router.back();
      else router.replace('/todos');
    } catch {
      setError('The todo was not saved. Try again.');
    }
  };

  return (
    <FormScreen backLabel="Back" backHref="/todos" title="Change the todo" onSave={onSave} saving={save.isPending} error={error}>
      <TextField label="What to do" value={title} onChangeText={setTitle} maxLength={200} />
      {hasOwnDate ? (
        <TextField label="By (dd/mm/yyyy)" value={due} onChangeText={setDue} keyboardType="numbers-and-punctuation" />
      ) : null}
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline maxLength={2000} />
    </FormScreen>
  );
}
