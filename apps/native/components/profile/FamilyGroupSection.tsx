import { useAuth, useFamilyGroup } from '@meals_client/core';
import { AppText } from '../ui';
import { Avatar } from './Avatar';
import { InviteRow } from './InviteRow';
import { SettingsRow, SettingsSection } from './SettingsList';

/** The household's members, you first, and an invite for one more. The server calls the household a family group. */
export function FamilyGroupSection() {
  const { user } = useAuth();
  const { data: group, isError } = useFamilyGroup();
  const others = (group?.users ?? []).filter((member) => member.name !== user?.name);

  return (
    <SettingsSection
      label="Members"
      hint={isError ? 'Could not load your household.' : 'Each member connects only their own calendar and inbox.'}
    >
      <MemberRow name={user?.name} pictureUrl={user?.pictureUrl} isYou />
      {others.map((member, index) => (
        <MemberRow key={member.name ?? index} name={member.name} pictureUrl={member.pictureUrl} />
      ))}
      <InviteRow />
    </SettingsSection>
  );
}

function MemberRow({ name, pictureUrl, isYou = false }: { name?: string; pictureUrl?: string; isYou?: boolean }) {
  return (
    <SettingsRow
      leading={<Avatar pictureUrl={pictureUrl} name={name} size={36} />}
      title={
        <AppText variant="bodyStrong">
          {name ?? 'Member'}
          {isYou ? <AppText variant="body" color="muted"> · you</AppText> : null}
        </AppText>
      }
    />
  );
}
