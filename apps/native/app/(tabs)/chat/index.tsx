import { useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChatConversations, type ChatConversationSummary } from '@meals_client/core';
import { useAreaName, useAreas } from '../../../components/hestia/areas';
import { ChatIcon, FlameMark } from '../../../components/hestia/icons';
import { Card, Mark, Row } from '../../../components/hestia/Row';
import { HText } from '../../../components/hestia/Text';
import { contentColumn, hestia } from '../../../theme/hestia';

/**
 * The Chat tab: the member's chats, newest first. Each one shows the icon of its area.
 * An area screen opens it with ?area=<key> to show only that area's chats.
 */
export default function ChatsScreen() {
  const router = useRouter();
  const { area } = useLocalSearchParams<{ area?: string }>();
  const areas = useAreas();
  const areaName = useAreaName();
  const { data: chats, isLoading, isError, refetch } = useChatConversations();
  const [search, setSearch] = useState('');

  // A chat about a todo has no title until the member writes in it. It opens from the todo.
  const shown = useMemo(() => chats?.filter((chat) => chat.title && (!area || chat.area === area)) ?? [], [chats, area]);
  const found = useMemo(() => matching(shown, search), [shown, search]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <HText accessibilityRole="header" style={styles.title}>Chat</HText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/chat/[id]', params: area ? { id: 'new', area } : { id: 'new' } })}
            style={({ pressed }) => [styles.newChat, pressed && styles.pressed]}
          >
            <HText style={styles.newChatLabel}>New chat</HText>
          </Pressable>
        </View>

        {area ? (
          <View style={styles.filter}>
            <HText style={styles.filterText}>Only {areaName(area)}</HText>
            <Pressable accessibilityRole="button" onPress={() => router.setParams({ area: undefined })} style={styles.filterClear}>
              <HText style={styles.filterClearLabel}>Show all</HText>
            </Pressable>
          </View>
        ) : null}

        <TextInput
          accessibilityLabel="Search chats"
          placeholder="Search chats"
          placeholderTextColor={hestia.colors.muted}
          value={search}
          onChangeText={setSearch}
          style={styles.search}
        />

        {isLoading && <ActivityIndicator color={hestia.colors.ember} />}
        {isError && (
          <Pressable accessibilityRole="button" onPress={() => refetch()}>
            <HText style={styles.note}>Could not load your chats. Tap to try again.</HText>
          </Pressable>
        )}
        {chats && shown.length === 0 && (
          <HText style={styles.note}>
            {area ? `No chats about ${areaName(area)} yet. Start one.` : 'No chats yet. Start one, or open an area from Home.'}
          </HText>
        )}

        {found.length > 0 ? (
          <Card label="Chats">
            {found.map((chat) => {
              const chatArea = areas.find((candidate) => candidate.key === chat.area);
              return (
                <Row
                  key={chat.id}
                  mark={<Mark icon={chatArea ? <chatArea.Icon size={20} /> : <ChatIcon size={20} />} />}
                  title={chat.title ?? 'New chat'}
                  detail={chat.area ? areaName(chat.area) : null}
                  state={shortTime(chat.updatedAt)}
                  action={chat.awaitingReply ? <FlameMark size={14} /> : null}
                  onPress={() => router.push({ pathname: '/chat/[id]', params: { id: chat.id } })}
                />
              );
            })}
          </Card>
        ) : null}

        <HText style={styles.note}>
          Chats are yours only. A chat from an area tells Hestia which area it is about.
        </HText>
      </ScrollView>
    </SafeAreaView>
  );
}

function matching(chats: ChatConversationSummary[], search: string) {
  const query = search.trim().toLowerCase();
  return query ? chats.filter((chat) => (chat.title ?? '').toLowerCase().includes(query)) : chats;
}

function shortTime(iso: string): string {
  const date = new Date(iso);
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday
    ? date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { ...contentColumn, padding: hestia.gutter, paddingTop: 24, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28 },
  newChat: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.ember,
    justifyContent: 'center',
  },
  newChatLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  search: {
    height: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.surface,
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
  },
  filter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  filterText: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  filterClear: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  filterClearLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
