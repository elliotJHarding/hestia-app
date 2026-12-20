import { useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChatConversations, type ChatConversationSummary } from '@meals_client/core';
import { useAreaName } from '../../../components/hestia/areas';
import { FlameMark } from '../../../components/hestia/icons';
import { HText, SectionLabel } from '../../../components/hestia/Text';
import { contentColumn, hestia } from '../../../theme/hestia';

/**
 * The Chat tab: the member's chats, grouped by area, newest area first.
 * An area screen opens it with ?area=<key> to show only that area's chats.
 */
export default function ChatsScreen() {
  const router = useRouter();
  const { area } = useLocalSearchParams<{ area?: string }>();
  const areaName = useAreaName();
  const { data: chats, isLoading, isError, refetch } = useChatConversations();
  const [search, setSearch] = useState('');

  const shown = useMemo(() => (area ? (chats ?? []).filter((chat) => chat.area === area) : chats ?? []), [chats, area]);
  const groups = useMemo(() => groupByArea(shown, search), [shown, search]);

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

        {groups.map(({ area: groupArea, items }) => (
          <View key={groupArea ?? 'none'} style={styles.group}>
            <SectionLabel>{areaName(groupArea)}</SectionLabel>
            <View style={styles.card}>
              {items.map((chat, index) => (
                <Pressable
                  key={chat.id}
                  accessibilityRole="link"
                  onPress={() => router.push({ pathname: '/chat/[id]', params: { id: chat.id } })}
                  style={({ pressed }) => [
                    styles.row,
                    index < items.length - 1 && styles.rowRule,
                    pressed && styles.pressed,
                  ]}
                >
                  <HText style={styles.rowTitle} numberOfLines={1}>{chat.title ?? 'New chat'}</HText>
                  {chat.awaitingReply ? <FlameMark size={14} /> : null}
                  <HText style={styles.rowTime}>{shortTime(chat.updatedAt)}</HText>
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        <HText style={styles.note}>
          Chats are yours only. A chat from an area tells Hestia which area it is about.
        </HText>
      </ScrollView>
    </SafeAreaView>
  );
}

function groupByArea(chats: ChatConversationSummary[], search: string) {
  const query = search.trim().toLowerCase();
  const groups = new Map<string | null, ChatConversationSummary[]>();
  // The server sends the newest chat first, so the groups come out newest first too.
  for (const chat of chats) {
    if (query && !(chat.title ?? '').toLowerCase().includes(query)) continue;
    groups.set(chat.area, [...(groups.get(chat.area) ?? []), chat]);
  }
  return [...groups].map(([area, items]) => ({ area, items }));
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
  group: { gap: 6 },
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, paddingHorizontal: 14, minHeight: 44 },
  rowRule: { borderBottomWidth: 1, borderBottomColor: hestia.colors.ruleSoft },
  rowTitle: { flex: 1 },
  rowTime: { fontSize: 12, color: hestia.colors.muted },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
