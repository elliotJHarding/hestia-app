import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSaveTodo, useTodos } from '@meals_client/core';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { Card } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { TodoRow } from '../../components/todos/TodoRow';
import { isOpen } from '../../components/todos/todos';
import { useTodoLinks } from '../../components/todos/useTodoLinks';
import { hestia } from '../../theme/hestia';

/**
 * The household's todos: what to do, by its due date, and what was done in the last 30 days.
 * Hestia adds todos from email and from near dates. A member adds their own here.
 */
export default function TodosScreen() {
  const { data: todos, isLoading, isError, isRefetching, refetch } = useTodos();
  const { aboutOf, openOf } = useTodoLinks();
  const open = (todos ?? []).filter(isOpen);
  const closed = (todos ?? []).filter((todo) => !isOpen(todo));

  return (
    <AreaScreen
      areaKey="todos"
      title="To do"
      loading={isLoading}
      error={isError && !todos ? { message: 'Could not load the todos.', retry: () => void refetch() } : undefined}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
      lastChange={newestChange((todos ?? []).map((todo) => todo.lastChange))}
    >
      <AddTodo />
      <Card label="To do">
        {open.length === 0 ? <HText style={styles.empty}>Nothing to do.</HText> : null}
        {open.map((todo) => (
          <TodoRow key={todo.id} todo={todo} about={aboutOf(todo)} onOpen={openOf(todo)} removable />
        ))}
      </Card>
      {closed.length > 0 ? (
        <Card label="Done in the last 30 days">
          {closed.map((todo) => (
            <TodoRow key={todo.id} todo={todo} about={aboutOf(todo)} onOpen={openOf(todo)} />
          ))}
        </Card>
      ) : null}
    </AreaScreen>
  );
}

/** One line to add a todo. A todo added here is the member's own, about nothing in particular. */
function AddTodo() {
  const [title, setTitle] = useState('');
  const save = useSaveTodo();
  const add = () => {
    if (!title.trim()) return;
    save.mutate({ input: { title: title.trim(), kind: 'OTHER' } }, { onSuccess: () => setTitle('') });
  };
  return (
    <View style={styles.add}>
      <View style={styles.addLine}>
        <TextInput
          accessibilityLabel="New todo"
          placeholder="Add a todo"
          placeholderTextColor={hestia.colors.muted}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={add}
          returnKeyType="done"
          maxLength={200}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: save.isPending || !title.trim() }}
          disabled={save.isPending || !title.trim()}
          onPress={add}
          style={({ pressed }) => [styles.addButton, (pressed || save.isPending || !title.trim()) && styles.pressed]}
        >
          <HText style={styles.addLabel}>{save.isPending ? 'Adding…' : 'Add'}</HText>
        </Pressable>
      </View>
      {save.isError ? <HText style={styles.error}>The todo was not added. Try again.</HText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft, fontSize: 14, color: hestia.colors.muted },
  add: { gap: 6 },
  addLine: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    fontFamily: hestia.fonts.regular,
    fontSize: 14,
    color: hestia.colors.ink,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.field,
  },
  addButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.ember,
  },
  addLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  error: { fontSize: 13, color: hestia.colors.problem },
  pressed: { opacity: 0.6 },
});
