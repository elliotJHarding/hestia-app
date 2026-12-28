import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth, useHouseholdStatus } from '@meals_client/core';
import { StepError, StepScreen, TextButton } from '../components/onboarding/StepScreen';
import { Button, TextField } from '../components/ui';

/** For a signed-in person with no household. They need an invite: Hestia opens no household by itself. */
export default function InvitationScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const status = useHouseholdStatus();
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onOpen = () => {
    const code = codeIn(link);
    if (!code) {
      setError('That doesn’t look like an invite link. Paste the whole thing.');
      return;
    }
    router.push({ pathname: '/join/[code]', params: { code } });
  };

  return (
    <StepScreen
      title="Got an invite?"
      intro="Hestia is invite-only for now. Paste your link here."
      actions={
        <>
          <Button label="Continue" onPress={onOpen} disabled={link.trim() === ''} />
          <TextButton label="I’ve already joined" onPress={() => void status.refetch()} disabled={status.isFetching} />
          <TextButton label={`Not ${user?.givenName ?? 'you'}? Switch account`} onPress={() => void logout()} />
        </>
      }
    >
      <TextField label="Invite link" value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} />
      <StepError>{error}</StepError>
    </StepScreen>
  );
}

/** The code at the end of an invite link, or the code alone. */
const codeIn = (link: string) => /(?:^|\/join\/)([\w-]{20,})\/?$/.exec(link.trim())?.[1];
