import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTodoChat } from '@meals_client/core';
import { HText } from '../../components/hestia/Text';
import { helpStyles } from '../../components/hestia/Help';
import { Button } from '../../components/ui/Button';
import { hestia } from '../../theme/hestia';

/** Opens the chat about a todo (?id=), where Hestia does it on a website. ?start=1: the member asked for it just now. */
export default function OpenWebJobScreen() {
  const { id, start } = useLocalSearchParams<{ id: string; start?: string }>();
  const router = useRouter();
  const { mutate: openChat, isError } = useTodoChat();
  const open = () => openChat(id, {
    onSuccess: (chat) => router.replace({ pathname: '/todos/chat/[id]', params: { id: chat.id, ...(start && { start }) } }),
  });
  useEffect(open, [id]);
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={[helpStyles.screen, { justifyContent: 'center', padding: hestia.gutter, gap: 14 }]}>
      {isError ? (
        <>
          <HText>Hestia couldn’t open the chat.</HText>
          <Button label="Try again" onPress={open} />
          <Button label="Back" variant="secondary" onPress={() => (router.canGoBack() ? router.back() : router.replace('/todos'))} />
        </>
      ) : <ActivityIndicator color={hestia.colors.ember} />}
    </SafeAreaView>
  );
}
