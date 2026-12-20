import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChatConversations, type ChangeSource } from '@meals_client/core';
import { changeDate } from './dates';
import { BackIcon, ChatIcon, PlusIcon } from './icons';
import { HText } from './Text';
import { useIsWide } from '../ui/useIsWide';
import { contentColumn, hestia } from '../../theme/hestia';

/**
 * The top of every area, as in the Cars mockup: back to Home, the area's name, and its chats.
 * The chats button counts the member's chats in this area and opens them; with none, it starts one.
 * Children go under the title, for example the Meals sections.
 * On a wide window the side navigation leads Home, so the back link is not shown.
 */
export function AreaHeader({ areaKey, title, children }: { areaKey: string; title: string; children?: ReactNode }) {
  const router = useRouter();
  const { data: chats } = useChatConversations();
  const chatCount = chats?.filter((chat) => chat.area === areaKey).length ?? 0;
  const wide = useIsWide();

  const openChats = () =>
    chatCount > 0
      ? router.push({ pathname: '/chat', params: { area: areaKey } })
      : router.push({ pathname: '/chat/[id]', params: { id: 'new', area: areaKey } });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.header, wide && styles.headerWide]}>
      {wide ? null : (
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/')} style={styles.back}>
          <BackIcon />
          <HText style={styles.backLabel}>Home</HText>
        </Pressable>
      )}
      <View style={styles.titleRow}>
        <HText accessibilityRole="header" style={styles.title} numberOfLines={1}>{title}</HText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={chatCount > 0 ? `${title} chats, ${chatCount}` : `New chat about ${title}`}
          onPress={openChats}
          style={({ pressed }) => [styles.chats, pressed && styles.pressed]}
        >
          <ChatIcon size={22} />
          {chatCount > 0 ? <HText style={styles.chatCount}>{chatCount}</HText> : null}
        </Pressable>
      </View>
      {children}
    </SafeAreaView>
  );
}

type AreaScreenProps = {
  areaKey: string;
  title: string;
  children: ReactNode;
  /** The main action, for example "Add car". */
  action?: { label: string; onPress: () => void };
  loading?: boolean;
  /** Shown instead of the content when the data did not load. */
  error?: { message: string; retry: () => void };
  /** Pull to refresh. */
  onRefresh?: () => void;
  refreshing?: boolean;
  /** The newest change on the screen, for the line at the bottom. */
  lastChange?: ChangeSource | null;
  /** Where the data comes from, before the line that names the last change. */
  sourceNote?: string;
};

/** An area dashboard: the header, then a scrolling column of cards that ends with a source line. */
export function AreaScreen({
  areaKey, title, children, action, loading, error, onRefresh, refreshing = false, lastChange, sourceNote,
}: AreaScreenProps) {
  return (
    <View style={styles.screen}>
      <AreaHeader areaKey={areaKey} title={title} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {action ? (
          <Pressable
            accessibilityRole="button"
            onPress={action.onPress}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            <PlusIcon size={16} color={hestia.colors.emberDeep} />
            <HText style={styles.actionLabel}>{action.label}</HText>
          </Pressable>
        ) : null}
        {loading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
        {error ? (
          <Pressable accessibilityRole="button" onPress={error.retry} style={styles.errorRow}>
            <HText style={styles.note}>{error.message} Tap to try again.</HText>
          </Pressable>
        ) : null}
        {!loading && !error ? children : null}
        <SourceLine note={sourceNote} lastChange={lastChange} />
      </ScrollView>
    </View>
  );
}

function SourceLine({ note, lastChange }: { note?: string; lastChange?: ChangeSource | null }) {
  const changed = lastChange ? `Last changed by ${lastChange.name}, ${changeDate(lastChange.at)}.` : null;
  const text = [note, changed].filter(Boolean).join(' ');
  return text ? <HText style={styles.note}>{text}</HText> : null;
}

/** The newest of several last changes, for an area that shows many items. */
export function newestChange(changes: (ChangeSource | null | undefined)[]): ChangeSource | null {
  return changes.reduce<ChangeSource | null>(
    (newest, change) => (change && (!newest || change.at > newest.at) ? change : newest),
    null,
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  header: { ...contentColumn, paddingHorizontal: hestia.gutter, gap: hestia.spacing.sm, backgroundColor: hestia.colors.paper },
  headerWide: { paddingTop: hestia.spacing.xl },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 12, minHeight: 32, alignSelf: 'flex-start' },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flexShrink: 1, fontFamily: hestia.fonts.bold, fontSize: 28 },
  chats: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chatCount: { position: 'absolute', top: 4, right: 2, fontFamily: hestia.fonts.bold, fontSize: 10 },
  content: {
    ...contentColumn,
    padding: hestia.gutter,
    paddingTop: hestia.spacing.md,
    gap: hestia.spacing.lg,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: hestia.colors.emberRule,
    borderRadius: hestia.radius.field,
  },
  actionLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  errorRow: { minHeight: 44, justifyContent: 'center' },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
