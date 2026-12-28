import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Platform } from 'react-native';
import { useAcceptInvite, useAuth, useInvitePreview } from '@meals_client/core';
import { SignInCard } from '../../components/hestia/SignInCard';
import { Face } from '../../components/onboarding/Face';
import { StepError, StepScreen, TextButton } from '../../components/onboarding/StepScreen';
import { messageOf } from '../../components/profile/messageOf';
import { Button, LoadingState, Screen } from '../../components/ui';

const ANDROID_APP = 'https://github.com/elliotJHarding/hestia-app/releases/latest';

/**
 * An invite to a household: `https://<the web app>/join/<code>`. It works with no sign-in, so that a person can read
 * who invites them, and to what, before they give their Google account. They then accept with a button, not on
 * arrival: they see which account they use first.
 */
export default function JoinScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const preview = useInvitePreview(code);
  const accept = useAcceptInvite();
  const [error, setError] = useState<string | null>(null);

  const onAccept = async () => {
    setError(null);
    try {
      await accept.mutateAsync(code);
      if (Platform.OS !== 'web') router.replace('/welcome');
    } catch (e) {
      setError(messageOf(e, 'That didn’t work. Please try again.'));
    }
  };

  // First, because a used invite has no preview any more.
  if (accept.isSuccess) {
    return (
      <StepScreen
        title="You’re in"
        intro="Hestia works best as an app. Android will check you’re happy to install it. Then sign in with the same Google account."
        actions={
          <>
            <Button label="Get the app" onPress={() => void Linking.openURL(ANDROID_APP)} />
            <TextButton label="Stay in the browser" onPress={() => router.replace('/welcome')} />
          </>
        }
      />
    );
  }
  if (loading || preview.isLoading) {
    return <Screen><LoadingState /></Screen>;
  }
  if (!preview.data) {
    return (
      <StepScreen
        title="This invite isn’t working"
        intro={messageOf(preview.error, 'Hestia didn’t answer. Check your connection and try again.')}
        actions={
          <>
            <Button label="Try again" onPress={() => void preview.refetch()} loading={preview.isFetching} />
            {user ? <TextButton label="Go to Home" onPress={() => router.replace('/')} /> : null}
          </>
        }
      />
    );
  }
  const { invitedBy, invitedByPictureUrl, opensHousehold } = preview.data;
  const host = firstWord(invitedBy);
  if (!user) {
    return (
      <StepScreen
        face={<Face name={invitedBy} pictureUrl={invitedByPictureUrl} />}
        title={opensHousehold ? 'You’ve been invited to Hestia' : `You’ve been invited to ${host}’s household`}
        intro="It keeps on top of the house stuff: bills, cars, insurance, and what needs doing."
        actions={<SignInCard bare />}
      />
    );
  }
  const name = user.name ?? 'there';
  return (
    <StepScreen
      face={<Face name={name} pictureUrl={user.pictureUrl} />}
      title={`Hi ${user.givenName ?? firstWord(name)}`}
      intro={
        opensHousehold
          ? `You’ll have your own household, separate from ${host}’s.`
          : `You’ll share ${host}’s household and its to-dos. Your chats and email stay yours.`
      }
      actions={
        <>
          <StepError>{error}</StepError>
          <Button label="Join" onPress={onAccept} loading={accept.isPending} />
          <TextButton label="Not you? Switch account" onPress={() => void logout()} disabled={accept.isPending} />
        </>
      }
    />
  );
}

const firstWord = (name: string) => name.split(' ')[0];
