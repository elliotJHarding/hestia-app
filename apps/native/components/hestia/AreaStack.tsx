import { Stack } from 'expo-router';
import { hestia } from '../../theme/hestia';

/** An area's screens in one stack: the dashboard, and its add and edit screens. */
export function AreaStack() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: hestia.colors.paper } }} />;
}
