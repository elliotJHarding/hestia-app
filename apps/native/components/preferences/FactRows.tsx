import { useRouter } from 'expo-router';
import { useFacts } from '@meals_client/core';
import { Card, Row } from '../hestia/Row';

/** What Hestia found out for forms. It uses these, so that nobody enters them twice. */
export function FactRows() {
  const router = useRouter();
  const { data: facts = [] } = useFacts();
  if (facts.length === 0) return null;
  return (
    <Card label="Details for forms">
      {facts.map((fact) => (
        <Row
          key={fact.id}
          title={`${fact.name}: ${fact.value}`}
          detail={`${fact.about} · ${fact.source}`}
          note={fact.confirmed ? null : 'Not checked yet'}
          onPress={() => router.push({ pathname: '/preferences/fact/[id]', params: { id: fact.id } })}
        />
      ))}
    </Card>
  );
}
