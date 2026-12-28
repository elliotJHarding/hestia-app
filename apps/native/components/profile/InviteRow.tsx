import { useState } from 'react';
import { Share } from 'react-native';
import { useInviteToHousehold } from '@meals_client/core';
import { AppText } from '../ui';
import { messageOf } from './messageOf';
import { RowAction, SettingsRow } from './SettingsList';

/** Invites one person to the household. The link stays on screen, because a browser can have no share sheet. */
export function InviteRow() {
  const invite = useInviteToHousehold();
  const [error, setError] = useState<string | null>(null);

  const onInvite = async () => {
    setError(null);
    try {
      const { link } = await invite.mutateAsync();
      await shareLink(link, 'Join my household on Hestia');
    } catch (e) {
      setError(messageOf(e, 'That didn’t work. Please try again.'));
    }
  };

  return (
    <>
      <SettingsRow
        title="Someone you live with"
        detail={error ?? 'You’ll share the same areas and to-dos. Chats and email stay private.'}
        trailing={<RowAction label="Invite" onPress={onInvite} loading={invite.isPending} />}
      />
      {invite.data ? <InviteLinkText link={invite.data.link} /> : null}
    </>
  );
}

export function InviteLinkText({ link }: { link: string }) {
  return (
    <SettingsRow
      title={<AppText variant="body" selectable>{link}</AppText>}
      detail="For one person. It works once, and runs out in 7 days."
    />
  );
}

/** Opens the share sheet. With none, or when the member closes it, the link on screen is enough. */
export async function shareLink(link: string, message: string): Promise<void> {
  try {
    await Share.share({ message: `${message}: ${link}` });
  } catch {
    // The link is on screen.
  }
}
