import { useRouter } from 'expo-router';
import { usePreferences } from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { SuggestedPreferences } from '../../components/preferences/SuggestedPreferences';

/** How the members like things. Hestia follows these in every task. */
export default function PreferencesScreen() {
  const router = useRouter();
  const { data: preferences = [], isError, isSuccess } = usePreferences();
  const kept = preferences.filter(({ status }) => status === 'KEPT');
  return (
    <DetailScreen title="What Hestia knows" home="/household">
      {isError ? <HText>Could not load this. Try again.</HText> : null}
      <SuggestedPreferences />
      {isSuccess && preferences.length === 0 ? (
        <HText>Nothing yet. Tell Hestia how you like things in a chat.</HText>
      ) : null}
      {kept.length > 0 ? (
        <Card label="What Hestia knows">
          {kept.map((preference) => (
            <Row
              key={preference.id}
              title={preference.text}
              detail={preference.basis}
              note={preference.member ? 'Only you see this' : null}
              onPress={() => router.push({ pathname: '/preferences/[id]', params: { id: preference.id } })}
            />
          ))}
        </Card>
      ) : null}
    </DetailScreen>
  );
}
