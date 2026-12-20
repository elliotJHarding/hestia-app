import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTodoAction, type Todo } from '@meals_client/core';
import { Section } from '../cars/parts';
import { CheckIcon, ChevronIcon } from '../hestia/icons';
import { HText } from '../hestia/Text';
import { shortDate } from '../hestia/dates';
import { hestia } from '../../theme/hestia';
import { aboutText, doneLabel, isOpen, whenText, whenTone } from './todos';

export interface TodoRowProps {
  todo: Todo;
  /** What the todo is about, like a car's name, when the screen does not already say it. */
  about?: string | null;
  /** Opens what the todo is about. */
  onOpen?: () => void;
  /** Shows a remove button, for the full list. */
  removable?: boolean;
}

/**
 * One todo, as a plain task list shows it: a round check, what to do, and one line of when and what about.
 * Only the date has colour: red when overdue, ember when near. The check closes the todo, or opens it again.
 */
export function TodoRow({ todo, about, onOpen, removable }: TodoRowProps) {
  const action = useTodoAction();
  const open = isOpen(todo);
  const busy = action.isPending;
  const when = open ? whenText(todo) : closedText(todo);
  const tone = open ? whenTone(todo) : null;
  const rest = open ? aboutText(todo, about) : null;
  // A rule's basis only repeats its date, so only a todo from an email shows its basis.
  const basis = open && todo.origin !== 'RULE' ? todo.basis : null;

  const body = (
    <>
      <HText style={[styles.title, !open && styles.closedTitle]}>{todo.title}</HText>
      {when || rest ? (
        <HText style={styles.detail} numberOfLines={2}>
          {when ? <HText style={[styles.detail, tone && { color: TONE_INK[tone] }]}>{when}</HText> : null}
          {when && rest ? ' · ' : null}
          {rest}
        </HText>
      ) : null}
      {basis ? <HText style={styles.basis} numberOfLines={1}>{basis}</HText> : null}
      {action.isError ? <HText style={styles.error}>That did not save. Try again.</HText> : null}
    </>
  );

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: !open, disabled: busy }}
        accessibilityLabel={open ? `${doneLabel(todo)}: ${todo.title}` : `Open again: ${todo.title}`}
        disabled={busy}
        hitSlop={10}
        onPress={() => action.mutate({ id: todo.id, action: open ? 'done' : 'reopen' })}
        style={({ pressed }) => [styles.check, !open && styles.checked, (pressed || busy) && styles.pressed]}
      >
        {open ? null : <CheckIcon size={13} />}
      </Pressable>
      {onOpen ? (
        <Pressable accessibilityRole="link" onPress={onOpen} style={({ pressed }) => [styles.body, pressed && styles.pressed]}>
          {body}
        </Pressable>
      ) : (
        <View style={styles.body}>{body}</View>
      )}
      {removable && open ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove: ${todo.title}`}
          disabled={busy}
          hitSlop={10}
          onPress={() => action.mutate({ id: todo.id, action: 'remove' })}
          style={({ pressed }) => [styles.trailing, pressed && styles.pressed]}
        >
          <CrossIcon />
        </Pressable>
      ) : onOpen ? (
        <View style={styles.trailing}>
          <ChevronIcon size={15} color={hestia.colors.stoneLight} />
        </View>
      ) : null}
    </View>
  );
}

const TONE_INK = { problem: hestia.colors.problem, soon: hestia.colors.emberDeep } as const;

/** "Done by Sam, 20 Dec" or "No longer needed, 20 Dec". */
function closedText(todo: Todo): string {
  const on = todo.closedOn ? `, ${shortDate(todo.closedOn)}` : '';
  return todo.closedBecause === 'DONE' ? `Done by ${todo.closedBy ?? 'a member'}${on}` : `No longer needed${on}`;
}

function CrossIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24">
      <Path d="M6 6l12 12M18 6L6 18" stroke={hestia.colors.stoneLight} strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** "Needs you" on an area's screen: the open todos about its items. Nothing shows when nothing needs the member. */
export function NeedsYou({ todos, aboutOf, openOf }: {
  todos: Todo[];
  aboutOf?: (todo: Todo) => string | null;
  openOf?: (todo: Todo) => (() => void) | undefined;
}) {
  if (todos.length === 0) return null;
  return (
    <Section title="Needs you">
      {todos.map((todo) => (
        <TodoRow key={todo.id} todo={todo} about={aboutOf?.(todo)} onOpen={openOf?.(todo)} />
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: hestia.colors.stoneLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: hestia.colors.stoneLight },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 15, lineHeight: 21 },
  closedTitle: { color: hestia.colors.muted, textDecorationLine: 'line-through' },
  detail: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  basis: { fontSize: 12, color: hestia.colors.stoneLight },
  error: { fontSize: 13, color: hestia.colors.problem },
  trailing: { paddingTop: 3 },
  pressed: { opacity: 0.6 },
});
