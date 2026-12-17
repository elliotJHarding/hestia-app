import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@meals_client/core';
import { Avatar } from '../../components/profile/Avatar';
import { FamilyGroupSection } from '../../components/profile/FamilyGroupSection';
import { GoogleConnectionSection } from '../../components/profile/GoogleConnectionSection';
import { MailConnectionSection } from '../../components/profile/MailConnectionSection';
import { HText } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

/**
 * Household settings: who you are, your household, your Google calendar and your inbox.
 * Sign-out: the AuthGate in app/_layout routes to /login when `user` becomes null.
 */
export default function HouseholdScreen() {
  const { user, logout } = useAuth();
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

        <View style={styles.identity}>
          <Avatar pictureUrl={user?.pictureUrl} name={user?.name} size={48} />
          <HText style={styles.name}>{user?.name ?? 'You'}</HText>
        </View>

        <FamilyGroupSection />
        <GoogleConnectionSection />
        <MailConnectionSection />

        <Pressable
          accessibilityRole="button"
          disabled={signingOut}
          onPress={onSignOut}
          style={({ pressed }) => [styles.signOut, (pressed || signingOut) && styles.pressed]}
        >
          <HText style={styles.signOutLabel}>{signingOut ? 'Signing out…' : 'Sign out'}</HText>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { padding: hestia.gutter, paddingTop: 24, gap: 16 },
  title: { fontFamily: hestia.fonts.bold, fontSize: 28 },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  name: { fontFamily: hestia.fonts.semiBold, fontSize: 16 },
  signOut: {
    height: 44,
    marginTop: 8,
    borderRadius: hestia.radius.field,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutLabel: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.inkSoft },
  pressed: { opacity: 0.6 },
});
