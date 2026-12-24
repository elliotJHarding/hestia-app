import Constants from 'expo-constants';
import { Linking } from 'react-native';
import type { OutlookReturnTo } from '@meals_client/core';

/** The server sends the browser back to this build of the app: the release app and the dev app have their own scheme. */
export const outlookReturnTo: OutlookReturnTo = Constants.expoConfig?.scheme === 'hestia-dev' ? 'DEV_APP' : 'APP';

/** Opens Microsoft's consent page in the phone's browser. The browser then opens app/outlook.tsx. */
export async function openConsentPage(url: string): Promise<void> {
  await Linking.openURL(url);
}
