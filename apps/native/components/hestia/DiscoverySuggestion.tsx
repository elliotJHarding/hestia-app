import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useDiscoveryStatus, useStartDiscovery } from '@meals_client/core';
import { FlameMark } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/**
 * Suggests a discovery until the member starts one: Hestia fills Cars and Insurance from the member's inbox.
 * With no inbox connected, the suggestion sends the member to connect it first.
 * Returns null when there is nothing to suggest, so the caller can show its empty text.
 */
export function useDiscoverySuggestion(): JSX.Element | null {
  const status = useDiscoveryStatus();
  if (!status.data || status.data.lastConversationId) {
    return null;
  }
  return <DiscoverySuggestion inboxConnected={status.data.inboxConnected} />;
}

function DiscoverySuggestion({ inboxConnected }: { inboxConnected: boolean }) {
  const router = useRouter();
  const start = useStartDiscovery();

  const act = () => {
    if (!inboxConnected) {
      router.push('/household');
      return;
    }
    start.mutate(undefined, {
      onSuccess: (conversation) => router.push({ pathname: '/chat/[id]', params: { id: conversation.id } }),
    });
  };

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <FlameMark size={14} />
        <HText style={styles.title}>Fill in Cars and Insurance</HText>
      </View>
      <HText style={styles.text}>
        {inboxConnected
          ? 'Hestia can look through the last 13 months of your inbox for cars and insurance policies.'
          : 'Connect your inbox, and Hestia can find your cars and insurance policies in it.'}
      </HText>
      {start.isError && <HText style={styles.error}>Hestia could not start. Try again.</HText>}
      <Pressable
        accessibilityRole="button"
        onPress={act}
        disabled={start.isPending}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        {start.isPending ? (
          <ActivityIndicator color={hestia.colors.surface} />
        ) : (
          <HText style={styles.actionLabel}>{inboxConnected ? 'Look through my inbox' : 'Connect your inbox'}</HText>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    backgroundColor: hestia.colors.emberWash,
    borderWidth: 1,
    borderColor: hestia.colors.emberRule,
    borderRadius: hestia.radius.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: hestia.fonts.semiBold, fontSize: 15, color: hestia.colors.emberInk },
  text: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
  error: { fontSize: 13, color: hestia.colors.emberDeep },
  action: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.ember,
  },
  actionLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  pressed: { opacity: 0.7 },
});
