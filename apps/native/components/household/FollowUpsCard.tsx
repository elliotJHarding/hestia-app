import { useRouter } from 'expo-router';
import { useFollowUps } from '@meals_client/core';
import { ClockIcon } from '../hestia/icons';
import { Card, Mark, Row } from '../hestia/Row';

/** The way to what Hestia comes back to, once there is something. */
export function FollowUpsCard() {
  const router = useRouter();
  const { data: followUps = [] } = useFollowUps();
  if (followUps.length === 0) return null;

  const open = followUps.filter(({ status }) => status === 'OPEN').length;
  return (
    <Card label="Follow-ups">
      <Row
        mark={<Mark icon={<ClockIcon />} />}
        title="Follow-ups"
        state={open > 0 ? `${open}` : null}
        onPress={() => router.push('/follow-ups')}
      />
    </Card>
  );
}
