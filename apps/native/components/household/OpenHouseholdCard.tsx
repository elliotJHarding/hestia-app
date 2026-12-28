import { useHouseholdStatus, useOpenHousehold } from '@meals_client/core';
import { HouseIcon } from '../hestia/icons';
import { Card, Mark, Row } from '../hestia/Row';
import { messageOf } from '../profile/messageOf';
import { InviteLink } from './InviteLink';

/** Only for the person who runs this server: a new, separate household for somebody else. They connect their own agent. */
export function OpenHouseholdCard() {
  const operator = useHouseholdStatus().data?.operator === true;
  const open = useOpenHousehold();
  if (!operator) return null;

  const available = !open.isPending && !open.data;
  return (
    <Card label="New household">
      <Row
        mark={<Mark icon={<HouseIcon />} />}
        title="Set up a household for someone else"
        detail={open.isError ? messageOf(open.error, 'That didn’t work. Please try again.') : 'Completely separate from yours'}
        state={open.isPending ? 'Creating link…' : null}
        onPress={available ? () => open.mutate() : undefined}
      />
      {open.data ? <InviteLink link={open.data.link} /> : null}
    </Card>
  );
}
