import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@meals_client/core';
import { ConnectionsCard } from '../../components/household/ConnectionsCard';
import { FollowUpsCard } from '../../components/household/FollowUpsCard';
import { PreferencesCard } from '../../components/household/PreferencesCard';
import { OpenHouseholdCard } from '../../components/household/OpenHouseholdCard';
import { PeopleCard } from '../../components/household/PeopleCard';
import { QuestionsCard } from '../../components/household/QuestionsCard';
import { UpdateCard } from '../../components/household/UpdateCard';
import { HText } from '../../components/hestia/Text';
import { Button } from '../../components/ui';
import { contentColumn, hestia } from '../../theme/hestia';

/**
 * Who lives here, and whether each connection works. Everything about one connection is on its own screen, behind its row.
 * Sign-out: the AuthGate in app/_layout routes to /login when `user` becomes null.
 */
export default function HouseholdScreen() {
  const { logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const onSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <HText accessibilityRole="header" style={styles.title}>Household</HText>
        <UpdateCard />
        <PeopleCard />
        <ConnectionsCard />
        <QuestionsCard />
        <FollowUpsCard />
        <PreferencesCard />
        <OpenHouseholdCard />
        <Button label="Sign out" variant="secondary" onPress={onSignOut} loading={signingOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { ...contentColumn, padding: hestia.gutter, paddingTop: hestia.spacing.xl, gap: hestia.spacing.lg },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28 },
});
