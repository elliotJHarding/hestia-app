import { useRef, useState } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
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
  useSendChatMessage,
  useStartChat,
  type ChatMessage,
} from '@meals_client/core';
import { useAreaName } from './areas';
import { Composer } from './Composer';
import { FlameLoader } from './FlameLoader';
import { BackIcon, CheckIcon, FlameMark } from './icons';
import { HMarkdown } from './Markdown';
import { HText } from './Text';
import { useSeenReplies } from '../../platform/useSeenReplies';
import { contentColumn, hestia } from '../../theme/hestia';

/**
 * One chat with Hestia. The route id "new" is a chat that does not exist yet:
 * the first message creates it, then the route moves to the real id.
 */
export function ChatScreen({ backLabel, backHref, edges }: {
  backLabel: string;
  /** Where Back goes when the chat is the first screen, for example from a link. */
  backHref: Href;
  edges: Edge[];
}) {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; area?: string }>();
  const isNew = params.id === 'new';
  const areaName = useAreaName();
  const area = params.area ?? null;

  const { data: chat, isError } = useChatConversation(isNew ? undefined : params.id);
  useSeenReplies(chat);
  const startChat = useStartChat();
  const sendMessage = useSendChatMessage(params.id);
  const [draft, setDraft] = useState('');
  /** The message on its way to the server, which the chat does not hold yet. */
  const [sending, setSending] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);

  const messages = chat?.messages ?? [];
  const busy = startChat.isPending || sendMessage.isPending || Boolean(chat?.awaitingReply);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setSendError(null);
    setDraft('');
    setSending(text);
    try {
      if (isNew) {
        const created = await startChat.mutateAsync({ area, firstMessage: text });
        router.setParams({ id: created.id, area: undefined });
      } else {
        await sendMessage.mutateAsync(text);
      }
    } catch {
      setDraft(text);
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
              {chat?.title ?? 'New chat'}
            </HText>
            <HText style={styles.meta}>{chat?.todoId ? 'About a todo' : areaName(chat?.area ?? area)} · only you</HText>
          </View>
        </View>

        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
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
          {messages.map((message) => (
            <MessageView key={message.id} message={message} />
          ))}
          {sending && !chat?.awaitingReply && (
            <>
              <MemberBubble text={sending} />
              <Thinking steps={[]} activity="Sending your message" />
            </>
          )}
        </ScrollView>

        {sendError && <HText style={[styles.failed, styles.sendError]}>{sendError}</HText>}
        <Composer placeholder="Message Hestia" value={draft} onChange={setDraft} onSend={send} busy={busy} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function MemberBubble({ text }: { text: string | null }) {
  return (
    <View style={styles.memberBubble}>
      <HText selectable style={styles.memberText}>{text}</HText>
    </View>
  );
}

function MessageView({ message }: { message: ChatMessage }) {
  if (message.author === 'MEMBER') {
    return <MemberBubble text={message.text} />;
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
    </View>
  );
}

/** What Hestia learned from the member stays under the reply. The other steps show only while Hestia works. */
function rememberedIn({ steps }: ChatMessage): string[] {
  return (steps ?? []).filter((step) => step.startsWith('Remembered “'));
}

function Step({ text }: { text: string }) {
  return (
    <View style={styles.step}>
      <CheckIcon size={14} color={hestia.colors.emberDeep} />
      <HText style={styles.stepText}>{text}</HText>
    </View>
  );
}

/** The flame burns while Hestia works on a reply, beside the steps it took and what it does now. */
function Thinking({ steps, activity }: { steps: string[]; activity: string }) {
  return (
    <View style={styles.thinking} accessibilityLabel="Hestia is replying">
      <FlameLoader size={30} />
      <View style={styles.steps}>
        {steps.map((step, index) => <Step key={index} text={step} />)}
        <HText style={styles.thinkingText}>{activity}…</HText>
      </View>
    </View>
  );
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
  agent: { alignSelf: 'flex-start', maxWidth: '88%' },
  failed: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
  sendError: { ...contentColumn, paddingHorizontal: hestia.gutter, paddingBottom: 6 },
  thinking: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, alignSelf: 'flex-start', maxWidth: '100%' },
  steps: { flexShrink: 1, gap: 8, paddingTop: 5 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepText: { flexShrink: 1, fontSize: 14, lineHeight: 19, color: hestia.colors.inkSoft },
  thinkingText: { fontSize: 14, lineHeight: 19, color: hestia.colors.muted },
});
