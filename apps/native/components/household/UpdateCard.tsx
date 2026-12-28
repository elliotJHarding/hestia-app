import { useWaitingUpdate } from '../../platform/appUpdate';
import { FlameMark } from '../hestia/icons';
import { Card, Mark, Row } from '../hestia/Row';

/** Shows when a new version waits on this phone. It also starts by itself, the next time that the app starts. */
export function UpdateCard() {
  const restart = useWaitingUpdate();
  if (!restart) return null;
  return (
    <Card label="App update">
      <Row mark={<Mark icon={<FlameMark size={22} />} />} title="Update ready" state="Restart" tone="soon" onPress={restart} />
    </Card>
  );
}
