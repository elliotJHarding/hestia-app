import { useAuth, useFamilyGroup, useInviteToHousehold } from '@meals_client/core';
import { Card, Mark, Row } from '../hestia/Row';
import { PlusIcon } from '../hestia/icons';
import { Avatar } from '../profile/Avatar';
import { messageOf } from '../profile/messageOf';
import { hestia } from '../../theme/hestia';
import { InviteLink, shareLink } from './InviteLink';

/** The household's members, you first, and an invite for one more. The server calls the household a family group. */
export function PeopleCard() {
  const { user } = useAuth();
  const { data: group } = useFamilyGroup();
  const invite = useInviteToHousehold();
  const others = (group?.users ?? []).filter((member) => member.name !== user?.name);

  const onInvite = () =>
    invite.mutate(undefined, { onSuccess: ({ link }) => void shareLink(link, 'Join my household on Hestia') });

  return (
    <Card label="People">
      <Row mark={<Avatar pictureUrl={user?.pictureUrl} name={user?.name} />} title={user?.name ?? 'You'} state="You" />
      {others.map((member, index) => (
        <Row
          key={member.name ?? index}
          mark={<Avatar pictureUrl={member.pictureUrl} name={member.name} />}
          title={member.name ?? 'Member'}
        />
      ))}
      <Row
        mark={<Mark icon={<PlusIcon color={hestia.colors.emberDeep} />} />}
        title="Invite someone you live with"
        detail={invite.isError ? messageOf(invite.error, 'That didn’t work. Please try again.') : 'Your chats and email stay private.'}
        state={invite.isPending ? 'Creating link…' : null}
        onPress={invite.isPending ? undefined : onInvite}
      />
      {invite.data ? <InviteLink link={invite.data.link} /> : null}
    </Card>
  );
}
