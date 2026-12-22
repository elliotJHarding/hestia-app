import { useMealsApi, type PushApi } from '@meals_client/core';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

// The member sees a reply in the open app, so a notification shows only while the app is in the background.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** The screens that a notification can open, by the name that the server gives. */
const SCREENS = { todos: '/todos', household: '/household' } as const;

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
      router.push({ pathname: '/todos/[id]', params: { id: data.todoId } });
    } else if (screen) {
      Notifications.clearLastNotificationResponse();
      router.push(screen);
    }
  }, [tapped]);
}

async function registerThisPhone(pushApi: PushApi) {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return;
  const { data } = await Notifications.getDevicePushTokenAsync();
  await pushApi.registerDevice(data);
}
