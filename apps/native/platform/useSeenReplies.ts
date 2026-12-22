import { useMealsApi, type ChatConversation } from '@meals_client/core';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { clearChatNotification } from './pushNotifications';

/**
 * Tells the server when the member can see the newest reply of the chat, so that their phone does not notify them
 * about it. A chat under another screen, in the background or in a hidden browser tab is not seen.
 */
export function useSeenReplies(chat: ChatConversation | undefined) {
  const { chatApi } = useMealsApi();
  const appVisible = useIsAppVisible();
  const focused = useIsFocused();
  const visible = appVisible && focused;
  const chatId = chat?.id;
  const newestReply = chat?.messages.findLast((message) => message.author === 'AGENT' && message.status !== 'PENDING')?.id;

  useEffect(() => {
    if (!visible || !chatId || !newestReply) return;
    chatApi.markSeen(chatId).catch((e) => console.warn('Could not mark the chat as seen', e));
    clearChatNotification(chatId).catch((e) => console.warn('Could not clear the chat notification', e));
  }, [visible, chatId, newestReply, chatApi]);
}

/** On the web, AppState follows the visibility of the browser tab. */
function useIsAppVisible(): boolean {
  const [visible, setVisible] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setVisible(state === 'active'));
    return () => subscription.remove();
  }, []);
  return visible;
}
