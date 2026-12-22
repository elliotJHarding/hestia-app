import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTodoAction, type Todo } from '@meals_client/core';
import { CheckIcon } from '../hestia/icons';
import { Card } from '../hestia/Row';
import { HText } from '../hestia/Text';
import { hestia } from '../../theme/hestia';
import { closedText, doneLabel, isOpen, whenLabel } from './todos';

/**
 * One todo on one line: a round check, what to do and what about, when, and whose it is. A tap opens the todo,
 * which holds the rest. The check closes it, or opens it again.
 */
export function TodoRow({ todo, about }: {
  todo: Todo;
  /** What the todo is about, like a car's name, when the screen does not already say it. */
  about?: string | null;
}) {
  const router = useRouter();
  const action = useTodoAction();
  const open = isOpen(todo);
  const busy = action.isPending;
  const when = open ? whenLabel(todo) : null;
  // "Pay the water bill" says already that it is about Water.
  const saysAbout = about && todo.title.toLowerCase().includes(about.toLowerCase());

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: !open, disabled: busy }}
        accessibilityLabel={open ? `${doneLabel(todo)}: ${todo.title}` : `Open again: ${todo.title}`}
        disabled={busy}
        onPress={() => action.mutate({ id: todo.id, action: open ? 'done' : 'reopen' })}
        style={({ pressed }) => [styles.checkArea, (pressed || busy) && styles.pressed]}
      >
        <View style={[styles.check, !open && styles.checked]}>{open ? null : <CheckIcon size={13} />}</View>
      </Pressable>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/todos/[id]', params: { id: todo.id } })}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <View style={styles.words}>
          <HText style={[styles.title, !open && styles.closedTitle]} numberOfLines={1}>
            {todo.title}
            {about && !saysAbout ? <HText style={styles.about}>{`  ${about}`}</HText> : null}
          </HText>
          {open ? null : <HText style={styles.closed}>{closedText(todo)}</HText>}
          {action.isError ? <HText style={styles.error}>That did not save. Try again.</HText> : null}
        </View>
        {when ? <HText style={[styles.when, styles[when.tone]]}>{when.text}</HText> : null}
        {open && todo.assignee ? <Initial name={todo.assignee.name} /> : null}
      </Pressable>
    </View>
  );
}

/** Whose todo it is. No initial means anyone's. */
function Initial({ name }: { name: string }) {
  return (
    <View accessibilityLabel={`For ${name}`} style={styles.initial}>
      <HText style={styles.initialText}>{name.charAt(0).toUpperCase()}</HText>
    </View>
  );
}

/** The open todos about an area's items: the round checks say what they are. Nothing shows when nothing needs the member. */
export function NeedsYou({ todos, aboutOf }: { todos: Todo[]; aboutOf?: (todo: Todo) => string | null }) {
  if (todos.length === 0) return null;
  return (
    <Card label="Needs you">
      {todos.map((todo) => (
        <TodoRow key={todo.id} todo={todo} about={aboutOf?.(todo)} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 48, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  checkArea: { width: 46, alignItems: 'center', justifyContent: 'center' },
  check: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: hestia.colors.stoneLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: hestia.colors.stoneLight },
  body: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingRight: 14 },
  words: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, lineHeight: 21 },
  about: { fontSize: 13, color: hestia.colors.muted },
  closedTitle: { color: hestia.colors.muted, textDecorationLine: 'line-through' },
  closed: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  error: { fontSize: 13, color: hestia.colors.problem },
  when: { fontSize: 13 },
  plain: { color: hestia.colors.muted },
  soon: { color: hestia.colors.emberDeep },
  problem: { color: hestia.colors.problem },
  initial: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hestia.colors.chip,
  },
  initialText: { fontFamily: hestia.fonts.bold, fontSize: 11, color: hestia.colors.stone },
  pressed: { opacity: 0.6 },
});
