import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth, useQuestions } from '@meals_client/core';
import { AgentSection } from '../../components/profile/AgentSection';
import { FamilyGroupSection } from '../../components/profile/FamilyGroupSection';
import { GoogleConnectionSection } from '../../components/profile/GoogleConnectionSection';
import { MailConnectionSection } from '../../components/profile/MailConnectionSection';
import { OpenHouseholdSection } from '../../components/profile/OpenHouseholdSection';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { Button } from '../../components/ui';
import { contentColumn, hestia } from '../../theme/hestia';

/**
 * Household settings: the members, the agent, your Google calendar, your inbox, and what Hestia asked.
 * Sign-out: the AuthGate in app/_layout routes to /login when `user` becomes null.
 */
export default function HouseholdScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { data: questions = [] } = useQuestions();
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

        <FamilyGroupSection />
        <AgentSection />
        <GoogleConnectionSection />
        <MailConnectionSection />
        <OpenHouseholdSection />
        {questions.length > 0 ? (
          <Card label="Questions">
            <Row
              title="What Hestia asked"
              detail="See and change your household's answers"
              onPress={() => router.push('/questions')}
            />
          </Card>
        ) : null}

        <Button label="Sign out" variant="secondary" onPress={onSignOut} loading={signingOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { ...contentColumn, padding: hestia.gutter, paddingTop: hestia.spacing.xl, gap: hestia.spacing.xl },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28 },
});
