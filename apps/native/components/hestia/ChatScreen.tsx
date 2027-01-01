import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import {
  useChatConversation,
  useChatJob,
  useSendChatMessage,
  useStartChat,
  useTodos,
  type ChatMessage,
  type OutgoingMessage,
} from '@meals_client/core';
import { useAreaName } from './areas';
import { PictureGrid, PictureTile, SentPicture } from './ChatPictures';
import { Composer, EMPTY_MESSAGE, isEmptyMessage } from './Composer';
import { ChatJob } from './ChatJob';
import { BackIcon, FlameMark } from './icons';
import { HMarkdown } from './Markdown';
import { HText } from './Text';
import { DoneSteps, Step, Thinking } from './Thinking';
import { TodoJob, useTodoJob } from '../todos/TodoJob';
import { useSeenReplies } from '../../platform/useSeenReplies';
import { contentColumn, hestia } from '../../theme/hestia';

/**
 * One chat with Hestia. The route id "new" is a chat that does not exist yet:
 * the first message creates it, then the route moves to the real id. ?listen=1: the member pressed the microphone on Home.
 */
export function ChatScreen({ backLabel, backHref, edges }: {
  backLabel: string;
  /** Where Back goes when the chat is the first screen, for example from a link. */
  backHref: Href;
  edges: Edge[];
}) {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; area?: string; start?: string; listen?: string }>();
  const isNew = params.id === 'new';
  const areaName = useAreaName();
  const area = params.area ?? null;

  const { data: chat, isError } = useChatConversation(isNew ? undefined : params.id);
  useSeenReplies(chat);
  const startChat = useStartChat();
  const sendMessage = useSendChatMessage(params.id);
  const [draft, setDraft] = useState(EMPTY_MESSAGE);
  /** The message on its way to the server, which the chat does not hold yet. */
  const [sending, setSending] = useState<OutgoingMessage | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);

  // A reload of the page must not turn the microphone on again.
  useFocusEffect(useCallback(() => {
    if (params.listen) router.setParams({ listen: undefined });
  }, [params.listen, router]));

  const { data: todos } = useTodos();
  const todo = todos?.find((candidate) => candidate.id === chat?.todoId);
  const job = useTodoJob(chat?.todoId);
  const chatJob = useChatJob(isNew ? undefined : params.id);

  const messages = chat?.messages ?? [];
  // A result keeps its place in the chat. What Hestia does now, or offers, is at the end.
  const endedAt = job?.endedAt ? Date.parse(job.endedAt) : Infinity;
  const isBeforeJob = ({ createdAt }: ChatMessage) => Date.parse(createdAt) <= endedAt;
  const busy = startChat.isPending || sendMessage.isPending || Boolean(chat?.awaitingReply);

  const send = async () => {
    if (isEmptyMessage(draft) || busy) return;
    const message = { ...draft, text: draft.text.trim() };
    setSendError(null);
    setDraft(EMPTY_MESSAGE);
    setSending(message);
    try {
      if (isNew) {
        const created = await startChat.mutateAsync({ area, firstMessage: message });
        router.setParams({ id: created.id, area: undefined });
      } else {
        await sendMessage.mutateAsync(message);
      }
    } catch {
      setDraft(message);
      setSendError('Your message was not sent. Try again.');
    } finally {
      setSending(null);
    }
  };

  return (
    <SafeAreaView edges={edges} style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <View style={styles.headerBar}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="link"
              onPress={() => (router.canGoBack() ? router.back() : router.replace(backHref))}
              style={styles.back}
            >
              <BackIcon />
              <HText style={styles.backLabel}>{backLabel}</HText>
            </Pressable>
            <HText accessibilityRole="header" style={styles.title} numberOfLines={1}>
              {todo?.title ?? chat?.title ?? 'New chat'}
            </HText>
            <HText style={styles.meta}>{chat?.todoId ? 'About a todo' : areaName(chat?.area ?? area)} · only you</HText>
          </View>
        </View>

        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          // The message bar grows with pictures, and the keyboard opens: keep the newest message in view.
          onLayout={() => scroll.current?.scrollToEnd({ animated: false })}
          keyboardShouldPersistTaps="handled"
        >
          {isNew && messages.length === 0 && !sending && (
            <View style={styles.intro}>
              <FlameMark size={28} filled={false} />
              <HText style={styles.introText}>
                Ask Hestia about the household{area ? ` and ${areaName(area).toLowerCase()}` : ''}.
              </HText>
            </View>
          )}
          {isError && <HText style={styles.failed}>Could not load this chat.</HText>}
          {messages.filter(isBeforeJob).map((message) => <MessageView key={message.id} chatId={params.id} message={message} />)}
          {todo ? <TodoJob todo={todo} job={job} startsNow={params.start === '1'} /> : null}
          {messages.filter((message) => !isBeforeJob(message)).map((message) => <MessageView key={message.id} chatId={params.id} message={message} />)}
          <ChatJob job={chatJob} />
          {sending && !chat?.awaitingReply && (
            <>
              {sending.pictures.length ? (
                <PictureGrid>
                  {sending.pictures.map(({ uri }) => <PictureTile key={uri} uri={uri} alone={sending.pictures.length === 1} />)}
                </PictureGrid>
              ) : null}
              <MemberBubble text={sending.text} />
              <Thinking steps={[]} activity="Sending your message" />
            </>
          )}
        </ScrollView>

        {sendError && <HText style={[styles.failed, styles.sendError]}>{sendError}</HText>}
        <Composer placeholder="Message Hestia" message={draft} onChange={setDraft} onSend={send} busy={busy} listensNow={params.listen === '1'} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Nothing when the member sent pictures with no words. */
function MemberBubble({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <View style={styles.memberBubble}>
      <HText selectable style={styles.memberText}>{text}</HText>
    </View>
  );
}

function MessageView({ chatId, message }: { chatId: string; message: ChatMessage }) {
  if (message.author === 'MEMBER') {
    const pictures = message.pictures ?? [];
    return (
      <>
        {pictures.length ? (
          <PictureGrid>
            {pictures.map((id) => <SentPicture key={id} chatId={chatId} id={id} alone={pictures.length === 1} />)}
          </PictureGrid>
        ) : null}
        <MemberBubble text={message.text} />
      </>
    );
  }
  if (message.status === 'PENDING') {
    return <Thinking steps={message.steps ?? []} activity={message.activity ?? 'Hestia is thinking'} />;
  }
  return (
    <View style={styles.agent}>
      {message.status === 'FAILED' ? (
        <HText selectable style={styles.failed}>{message.text}</HText>
      ) : (
        <HMarkdown>{message.text ?? ''}</HMarkdown>
      )}
      {rememberedIn(message).map((note) => <Step key={note} text={note} />)}
      {message.fromWeb ? <DoneSteps steps={message.steps} /> : null}
    </View>
  );
}

/** What Hestia learned from the member stays under the reply. The other steps show only while Hestia works. */
function rememberedIn({ steps }: ChatMessage): string[] {
  return (steps ?? []).filter((step) => step.startsWith('Remembered “'));
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  flex: { flex: 1 },
  headerBar: { borderBottomWidth: 1, borderBottomColor: hestia.colors.rule },
  header: { ...contentColumn, paddingHorizontal: hestia.gutter, paddingTop: 12, paddingBottom: 12 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, alignSelf: 'flex-start', minHeight: 32 },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  title: { fontFamily: hestia.fonts.bold, fontSize: 20 },
  meta: { fontSize: 12, color: hestia.colors.muted, marginTop: 2 },
  messages: { ...contentColumn, padding: hestia.gutter, paddingTop: 16, gap: 12, flexGrow: 1, justifyContent: 'flex-end' },
  intro: { alignItems: 'center', gap: 10, paddingVertical: 32 },
  introText: { color: hestia.colors.muted, textAlign: 'center' },
  memberBubble: {
    alignSelf: 'flex-end',
    maxWidth: '78%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: hestia.colors.ink,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 4,
  },
  memberText: { color: hestia.colors.paper },
  agent: { alignSelf: 'flex-start', maxWidth: '88%', gap: 8 },
  failed: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
  sendError: { ...contentColumn, paddingHorizontal: hestia.gutter, paddingBottom: 6 },
});
