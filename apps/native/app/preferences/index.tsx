import { useRouter } from 'expo-router';
import { useFacts, usePreferences } from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { FactRows } from '../../components/preferences/FactRows';
import { SuggestedPreferences } from '../../components/preferences/SuggestedPreferences';

/** How the members like things. Hestia follows these in every task. */
export default function PreferencesScreen() {
  const router = useRouter();
  const { data: preferences = [], isError, isSuccess } = usePreferences();
  const { data: facts = [] } = useFacts();
  const kept = preferences.filter(({ status }) => status === 'KEPT');
  return (
    <DetailScreen title="Memory" home="/household">
      {isError ? <HText>Couldn’t load this. Please try again.</HText> : null}
      <SuggestedPreferences />
      {isSuccess && preferences.length === 0 && facts.length === 0 ? (
        <HText>Nothing saved yet. Tell Hestia how you like things in a chat.</HText>
      ) : null}
      {kept.length > 0 ? (
        <Card label="Memory">
          {kept.map((preference) => (
            <Row
              key={preference.id}
              title={preference.text}
              detail={preference.basis}
              note={preference.member ? 'Only visible to you' : null}
              onPress={() => router.push({ pathname: '/preferences/[id]', params: { id: preference.id } })}
            />
          ))}
        </Card>
      ) : null}
      <FactRows />
    </DetailScreen>
  );
}
