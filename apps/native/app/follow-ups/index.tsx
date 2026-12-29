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
    <DetailScreen title="On Hestia's mind" home="/household">
      {isError ? <HText>Could not load this. Try again.</HText> : null}
      {isSuccess && followUps.length === 0 ? <HText>Nothing at the moment.</HText> : null}
      {followUps.length > 0 ? (
        <Card label="On Hestia's mind">
          {followUps.map((followUp) => (
            <Row
              key={followUp.id}
              title={followUp.question}
              detail={standingOf(followUp)}
              note={followUp.member ? 'Only you see this' : null}
              onPress={() => router.push({ pathname: '/follow-ups/[id]', params: { id: followUp.id } })}
            />
          ))}
        </Card>
      ) : null}
    </DetailScreen>
  );
}
