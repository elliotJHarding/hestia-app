import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatIcon, HomeTabIcon, HouseholdIcon } from '../../components/hestia/icons';
import { hestia } from '../../theme/hestia';
import { useUpdateChecks } from '../../platform/appUpdate';
import { usePushNotifications } from '../../platform/pushNotifications';
import { useIsWide } from '../../components/ui/useIsWide';

const BAR_HEIGHT = 68;

/**
 * The Hestia shell: Home, Chat and Household, as in the mockups. Areas open from Home.
 * On a wide window the side navigation (app/_layout.tsx) takes the place of the tab bar.
 */
export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const wide = useIsWide();
  usePushNotifications();
  useUpdateChecks();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: hestia.colors.ink,
        tabBarInactiveTintColor: hestia.colors.muted,
        tabBarStyle: wide
          ? styles.hidden
          : [styles.tabBar, { height: BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom }],
        tabBarLabelStyle: styles.label,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <HomeTabIcon color={color} /> }}
      />
      <Tabs.Screen
        name="chat"
        options={{ title: 'Chat', tabBarIcon: ({ color }) => <ChatIcon color={color} /> }}
      />
      <Tabs.Screen
        name="household"
        options={{ title: 'Household', tabBarIcon: ({ color }) => <HouseholdIcon color={color} /> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
  tabBar: {
    backgroundColor: hestia.colors.surface,
    borderTopColor: hestia.colors.rule,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  label: {
    fontFamily: hestia.fonts.semiBold,
    fontSize: 11,
  },
});
