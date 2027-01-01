import { useRouter } from 'expo-router';
import { useFollowUps } from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { standingOf } from '../../components/review/followUps';

/** What Hestia comes back to by itself, the nearest day first, then what is settled. */
export default function FollowUpsScreen() {
  const router = useRouter();
  const { data: followUps = [], isError, isSuccess } = useFollowUps();
  return (
    <DetailScreen title="Follow-ups" home="/household">
      {isError ? <HText>Couldn’t load your follow-ups. Please try again.</HText> : null}
      {isSuccess && followUps.length === 0 ? <HText>No follow-ups.</HText> : null}
      {followUps.length > 0 ? (
        <Card label="Follow-ups">
          {followUps.map((followUp) => (
            <Row
              key={followUp.id}
              title={followUp.question}
              detail={standingOf(followUp)}
              note={followUp.member ? 'Only visible to you' : null}
              onPress={() => router.push({ pathname: '/follow-ups/[id]', params: { id: followUp.id } })}
            />
          ))}
        </Card>
      ) : null}
    </DetailScreen>
  );
}
