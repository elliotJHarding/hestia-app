import { useRouter } from 'expo-router';
import { usePreferences } from '@meals_client/core';
import { FlameMark } from '../hestia/icons';
import { Card, Mark, Row } from '../hestia/Row';

/** The way to what Hestia learned about the members. */
export function PreferencesCard() {
  const router = useRouter();
  const { data: preferences, isSuccess } = usePreferences();
  // A server without preferences gives an error.
  if (!isSuccess) return null;

  const kept = preferences.filter(({ status }) => status === 'KEPT').length;
  return (
    <Card label="What Hestia knows">
      <Row
        mark={<Mark icon={<FlameMark size={22} />} />}
        title="What Hestia knows"
        detail="How you like things"
        state={kept > 0 ? `${kept}` : null}
        onPress={() => router.push('/preferences')}
      />
    </Card>
  );
}
