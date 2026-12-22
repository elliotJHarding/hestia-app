import { useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useChatConversation,
  useSendChatMessage,
  useStartChat,
  type ChatMessage,
} from '@meals_client/core';
import { useAreaName } from '../../../components/hestia/areas';
import { FlameLoader } from '../../../components/hestia/FlameLoader';
import { BackIcon, CheckIcon, FlameMark, SendIcon } from '../../../components/hestia/icons';
import { HMarkdown } from '../../../components/hestia/Markdown';
import { HText } from '../../../components/hestia/Text';
import { useSeenReplies } from '../../../platform/useSeenReplies';
import { contentColumn, hestia } from '../../../theme/hestia';

/**
 * One chat with Hestia. The route id "new" is a chat that does not exist yet:
 * the first message creates it, then the route moves to the real id.
 */
export default function ChatScreen() {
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
  const [sendError, setSendError] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);

  const messages = chat?.messages ?? [];
  const busy = startChat.isPending || sendMessage.isPending || Boolean(chat?.awaitingReply);
  const canSend = draft.trim().length > 0 && !busy;

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setSendError(null);
    setDraft('');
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
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <View style={styles.headerBar}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="link"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/chat'))}
              style={styles.back}
            >
              <BackIcon />
              <HText style={styles.backLabel}>Chat</HText>
            </Pressable>
            <HText accessibilityRole="header" style={styles.title} numberOfLines={1}>
              {chat?.title ?? 'New chat'}
            </HText>
            <HText style={styles.meta}>{areaName(chat?.area ?? area)} · only you</HText>
          </View>
        </View>

        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          {isNew && messages.length === 0 && (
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
        </ScrollView>

        {sendError && <HText style={[styles.failed, styles.sendError]}>{sendError}</HText>}
        <View style={styles.composerBar}>
          <View style={styles.composer}>
            <TextInput
              accessibilityLabel="Message Hestia"
              placeholder="Message Hestia"
              placeholderTextColor={hestia.colors.muted}
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              onKeyPress={(event) => {
                // On the web a multiline box takes Enter as a new line: send instead, unless Shift is down.
                const key = event.nativeEvent as { key: string; shiftKey?: boolean };
                if (Platform.OS === 'web' && key.key === 'Enter' && !key.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              submitBehavior="submit"
              returnKeyType="send"
              multiline
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              accessibilityState={{ disabled: !canSend }}
              disabled={!canSend}
              onPress={send}
              style={[styles.send, !canSend && styles.sendDisabled]}
            >
              <SendIcon />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function MessageView({ message }: { message: ChatMessage }) {
  if (message.author === 'MEMBER') {
    return (
      <View style={styles.memberBubble}>
        <HText selectable style={styles.memberText}>{message.text}</HText>
      </View>
    );
  }
  if (message.status === 'PENDING') {
    return <Thinking steps={message.steps ?? []} />;
  }
  return (
    <View style={styles.agent}>
      {message.status === 'FAILED' ? (
        <HText selectable style={styles.failed}>{message.text}</HText>
      ) : (
        <HMarkdown>{message.text ?? ''}</HMarkdown>
      )}
    </View>
  );
}

/** The flame burns while Hestia works on a reply, over the steps it took so far. */
function Thinking({ steps }: { steps: string[] }) {
  return (
    <View style={styles.thinking} accessibilityLabel="Hestia is replying">
      <FlameLoader size={30} />
      <View style={styles.steps}>
        {steps.map((step, index) => (
          <View key={index} style={styles.step}>
            <CheckIcon size={14} color={hestia.colors.emberDeep} />
            <HText style={styles.stepText}>{step}</HText>
          </View>
        ))}
        <HText style={styles.thinkingText}>Hestia is thinking…</HText>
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
  composerBar: { borderTopWidth: 1, borderTopColor: hestia.colors.rule, backgroundColor: hestia.colors.surface },
  composer: { ...contentColumn, flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingVertical: 10, paddingHorizontal: 12 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 11,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.pill,
    backgroundColor: hestia.colors.paper,
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: hestia.radius.pill,
    backgroundColor: hestia.colors.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.4 },
});
