import { useHouseholdStatus, useOpenHousehold } from '@meals_client/core';
import { InviteLinkText } from './InviteRow';
import { messageOf } from './messageOf';
import { RowAction, SettingsRow, SettingsSection } from './SettingsList';

/** Only for the person who runs this server: a new, separate household for somebody else. They connect their own agent. */
export function OpenHouseholdSection() {
  const operator = useHouseholdStatus().data?.operator === true;
  const open = useOpenHousehold();
  if (!operator) return null;

  return (
    <SettingsSection label="Open a household">
      <SettingsRow
        title="A household for someone else"
        detail={
          open.isError
            ? messageOf(open.error, 'That didn’t work. Please try again.')
            : 'Completely separate from yours. They connect their own agent.'
        }
        trailing={open.data ? null : <RowAction label="Open" onPress={() => open.mutate()} loading={open.isPending} />}
      />
      {open.data ? <InviteLinkText link={open.data.link} /> : null}
    </SettingsSection>
  );
}
