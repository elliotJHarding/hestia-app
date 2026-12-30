import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  isWebJobActive,
  useAskAboutTodo,
  useAssignTodo,
  useChatConversations,
  useHouseholdMembers,
  useTodoAction,
  useTodos,
  type OutgoingMessage,
  type Todo,
} from '@meals_client/core';
import { pounds } from '../../components/cars/carStatus';
import { DeleteButton } from '../../components/hestia/AreaCard';
import { Composer, EMPTY_MESSAGE, isEmptyMessage } from '../../components/hestia/Composer';
import { HelpTopBar, helpStyles } from '../../components/hestia/Help';
import { FlameMark } from '../../components/hestia/icons';
import { Card, LinkRow } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { useTodoJob } from '../../components/todos/TodoJob';
import { WebJobPart } from '../../components/todos/WebJobPart';
import { closedText, doneLabel, dueSentence, isOpen } from '../../components/todos/todos';
import { useTodoLinks } from '../../components/todos/useTodoLinks';
import { Button } from '../../components/ui/Button';
import { contentColumn, hestia } from '../../theme/hestia';

/** One todo: what its row leaves out, who does it, and a message box to Hestia about it. */
export default function TodoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: todos, isLoading } = useTodos();
  const todo = todos?.find((candidate) => candidate.id === id);
  const job = useTodoJob(id);
  const isWorking = !!job && isWebJobActive(job);
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={helpStyles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView style={styles.flex} contentContainerStyle={helpStyles.content} keyboardShouldPersistTaps="handled">
          <HelpTopBar backLabel="Back" fallback="/todos" saved={false} />
          {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
          {!isLoading && !todo ? <HText style={styles.quiet}>This todo is gone.</HText> : null}
          {todo ? <TodoFacts todo={todo} /> : null}
          {todo?.prepared && isOpen(todo) ? <Prepared text={todo.prepared} /> : null}
          {todo ? isWorking ? <WebJobPart todo={todo} open /> : <TodoActions todo={todo} /> : null}
        </ScrollView>
        {todo && !isWorking ? <AskHestia todo={todo} /> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function TodoFacts({ todo }: { todo: Todo }) {
  const facts = isOpen(todo) ? [dueSentence(todo), todo.amount === null ? null : pounds(todo.amount)] : [closedText(todo)];
  return (
    <View style={styles.facts}>
      <HText accessibilityRole="header" style={helpStyles.title}>{todo.title}</HText>
      {facts.filter(Boolean).map((fact) => <HText key={fact} style={styles.fact}>{fact}</HText>)}
      {todo.notes ? <HText selectable style={styles.notes}>{todo.notes}</HText> : null}
      {todo.basis ? <HText style={styles.quiet}>{todo.basis}</HText> : null}
    </View>
  );
}

function TodoActions({ todo }: { todo: Todo }) {
  const router = useRouter();
  const { aboutOf, openOf } = useTodoLinks();
  const action = useTodoAction();
  const open = isOpen(todo);
  // The server deletes a todo that a member added. It keeps the others, closed as not needed.
  const isMembers = todo.origin === 'MEMBER';
  const about = aboutOf(todo);
  const openItem = openOf(todo);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/todos'));
  const act = (name: 'done' | 'reopen' | 'remove') =>
    action.mutate({ id: todo.id, action: name }, { onSuccess: name === 'reopen' ? undefined : leave });

  return (
    <>
      {open ? <WhoDoesIt todo={todo} /> : null}
      <WebJobPart todo={todo} open={open} />
      <Card label="Actions">
        {openItem ? <LinkRow label={about ? `Open ${about}` : 'Open what it is about'} onPress={openItem} /> : null}
        {open ? (
          <LinkRow
            label={todo.origin === 'RULE' ? 'Change the words' : 'Change the words or the date'}
            onPress={() => router.push({ pathname: '/todos/edit', params: { id: todo.id } })}
          />
        ) : null}
        {open && !isMembers ? <LinkRow label="Not needed" onPress={() => act('remove')} /> : null}
        {open ? null : <LinkRow label="Open it again" onPress={() => act('reopen')} />}
      </Card>
      {open ? <Button label={doneLabel(todo)} onPress={() => act('done')} loading={action.isPending} /> : null}
      {open && isMembers ? <DeleteButton label="Delete this todo" onConfirm={() => act('remove')} busy={action.isPending} /> : null}
      {action.isError ? <HText style={styles.error}>That did not save. Try again.</HText> : null}
    </>
  );
}

/** What Hestia found or drafted, so that the member can do the todo at once. */
function Prepared({ text }: { text: string }) {
  return (
    <View accessibilityLabel="From Hestia" style={styles.prepared}>
      <View style={styles.preparedFlame}><FlameMark size={16} /></View>
      <HText selectable style={styles.preparedText}>{text}</HText>
    </View>
  );
}

/** One tap says who does it. A member who lives alone has no choice to make. */
function WhoDoesIt({ todo }: { todo: Todo }) {
  const { data: members = [] } = useHouseholdMembers();
  const assign = useAssignTodo();
  if (members.length < 2) return null;
  return (
    <View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Who does it" style={styles.chips}>
        {[null, ...members].map((member) => {
          const selected = (todo.assignee?.id ?? null) === (member?.id ?? null);
          return (
            <Pressable
              key={member?.id ?? 'anyone'}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                if (!selected) assign.mutate({ id: todo.id, member });
              }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <HText style={[styles.chipText, selected && styles.chipTextSelected]}>{member?.name ?? 'Anyone'}</HText>
            </Pressable>
          );
        })}
      </View>
      {assign.isError ? <HText style={styles.error}>That did not save. Try again.</HText> : null}
    </View>
  );
}

const SHORTCUTS = ['What can you do?', 'Something is wrong'] as const;

/** A message here goes to the member's own chat about the todo, which then opens. */
function AskHestia({ todo }: { todo: Todo }) {
  const router = useRouter();
  const { data: chats } = useChatConversations();
  const ask = useAskAboutTodo(todo.id);
  const [draft, setDraft] = useState(EMPTY_MESSAGE);
  const chat = chats?.find((candidate) => candidate.todoId === todo.id);
  const busy = ask.isPending || Boolean(chat?.awaitingReply);
  const openChat = (id: string) => router.push({ pathname: '/todos/chat/[id]', params: { id } });

  const send = (message: OutgoingMessage) => {
    if (isEmptyMessage(message) || busy) return;
    ask.mutate({ ...message, text: message.text.trim() }, {
      onSuccess: ({ id }) => {
        setDraft(EMPTY_MESSAGE);
        openChat(id);
      },
    });
  };

  return (
    <View>
      <View style={styles.ask}>
        <View style={styles.askLine}>
          <FlameMark size={16} />
          <HText style={styles.quiet}>{chat?.awaitingReply ? 'Hestia is replying' : 'Hestia can help with this'}</HText>
        </View>
        {ask.isError ? <HText style={styles.error}>Your message was not sent. Try again.</HText> : null}
        <View style={styles.chips}>
          {chat ? (
            <Pressable accessibilityRole="link" onPress={() => openChat(chat.id)} style={styles.chip}>
              <HText style={styles.chipText}>Open your chat</HText>
            </Pressable>
          ) : (
            SHORTCUTS.map((shortcut) => (
              <Pressable key={shortcut} accessibilityRole="button" disabled={busy} onPress={() => send({ text: shortcut, pictures: [] })} style={styles.chip}>
                <HText style={styles.chipText}>{shortcut}</HText>
              </Pressable>
            ))
          )}
        </View>
      </View>
      <Composer placeholder="Tell or ask Hestia" message={draft} onChange={setDraft} onSend={() => send(draft)} busy={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  facts: { gap: 4 },
  fact: { fontSize: 17, lineHeight: 26, color: hestia.colors.inkSoft },
  notes: { marginTop: 4, fontSize: 15, lineHeight: 22 },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  error: { fontSize: 13, lineHeight: 20, color: hestia.colors.problem },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.pill,
    backgroundColor: hestia.colors.surface,
  },
  prepared: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  preparedFlame: { width: 16, paddingTop: 3 },
  preparedText: { flex: 1, fontSize: 15, lineHeight: 21 },
  chipSelected: { backgroundColor: hestia.colors.ink, borderColor: hestia.colors.ink },
  chipText: { fontSize: 14 },
  chipTextSelected: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.surface },
  ask: { ...contentColumn, gap: 10, paddingHorizontal: hestia.gutter, paddingBottom: 14 },
  askLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
