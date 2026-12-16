import { Stack } from 'expo-router';
import { hestia } from '../../../theme/hestia';

/** The chat list and each chat, in one stack, so the tab bar stays visible in a chat. */
export default function ChatLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: hestia.colors.paper } }} />;
}
