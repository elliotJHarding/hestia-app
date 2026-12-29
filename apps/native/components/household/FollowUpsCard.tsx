import { useRouter } from 'expo-router';
import { useFollowUps } from '@meals_client/core';
import { FlameMark } from '../hestia/icons';
import { Card, Mark, Row } from '../hestia/Row';

/** The way to what Hestia comes back to, once there is something. */
export function FollowUpsCard() {
  const router = useRouter();
  const { data: followUps = [] } = useFollowUps();
  if (followUps.length === 0) return null;

  const open = followUps.filter(({ status }) => status === 'OPEN').length;
  return (
    <Card label="On Hestia's mind">
      <Row
        mark={<Mark icon={<FlameMark size={22} filled={false} />} />}
        title="On Hestia's mind"
        detail="Reminders, and things to find out"
        state={open > 0 ? `${open}` : null}
        onPress={() => router.push('/follow-ups')}
      />
    </Card>
  );
}
