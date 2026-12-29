import { useMealsApi, type PushApi } from '@meals_client/core';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

// While the app is open, two kinds show: a chat reply, which the server sends when the member is not looking at that chat,
// and Hestia's work on a website, which can wait for the member.
Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    const { conversationId, tag } = request.content.data ?? {};
    const shows = typeof conversationId === 'string' || (typeof tag === 'string' && tag.startsWith('web-job-'));
    return {
      shouldShowBanner: shows,
      shouldShowList: shows,
      shouldPlaySound: false,
      shouldSetBadge: false,
    };
  },
});

/** The screens that a notification can open, by the name that the server gives. */
const SCREENS = { home: '/', todos: '/todos', household: '/household' } as const;

/**
 * Registers this phone for push notifications and opens the chat or the screen of a tapped notification.
 * Android only: the server sends through FCM, and the build needs google-services.json (see app.config.js).
 */
export function usePushNotifications() {
  const { pushApi } = useMealsApi();

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    registerThisPhone(pushApi).catch((e) => console.warn('Could not register for push notifications', e));
    const subscription = Notifications.addPushTokenListener(({ data }) =>
      pushApi.registerDevice(data).catch((e) => console.warn('Could not register the new push token', e)),
    );
    return () => subscription.remove();
  }, [pushApi]);

  const tapped = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const data = tapped?.notification.request.content.data;
    const id = data?.conversationId;
    const screen = SCREENS[data?.screen as keyof typeof SCREENS];
    // Clear the tap once it is handled, or each new mount of the tabs opens the chat or the screen again.
    if (typeof id === 'string') {
      Notifications.clearLastNotificationResponse();
      router.push({ pathname: '/chat/[id]', params: { id } });
    } else if (typeof data?.todoId === 'string') {
      Notifications.clearLastNotificationResponse();
      // Hestia's work on a website is in the chat about the todo.
      const isWebJob = typeof data.tag === 'string' && data.tag.startsWith('web-job-');
      router.push({ pathname: isWebJob ? '/todos/web-job' : '/todos/[id]', params: { id: data.todoId } });
    } else if (screen) {
      Notifications.clearLastNotificationResponse();
      router.push(screen);
    }
  }, [tapped]);
}

/** Removes the chat's notification from the phone, because the member now sees the reply. */
export async function clearChatNotification(chatId: string) {
  if (Platform.OS !== 'android') return;
  // The server's tag for the chat. Expo's identifier is the tag, or a URL with the tag when Android showed the push.
  const tag = `chat-${chatId}`;
  const shown = await Notifications.getPresentedNotificationsAsync();
  await Promise.all(
    shown
      .map(({ request }) => request.identifier)
      .filter((identifier) => identifier.includes(tag))
      .map((identifier) => Notifications.dismissNotificationAsync(identifier)),
  );
}

async function registerThisPhone(pushApi: PushApi) {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return;
  const { data } = await Notifications.getDevicePushTokenAsync();
  await pushApi.registerDevice(data);
}
