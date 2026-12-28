import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isDiscoveryRunning, queryKeys, useDiscoveryStatus, useStartDiscovery } from '@meals_client/core';
import { usePushNotifications } from '../../platform/pushNotifications';
import { FlameLoader } from '../hestia/FlameLoader';
import { messageOf } from '../profile/messageOf';
import { Button } from '../ui';
import { FindsPicture, inWords, useFinds } from './Finds';
import { StepError, StepScreen } from './StepScreen';

/** Drawings and logos arrive on their own, some of them after the search has finished. */
const LOOK_AGAIN_MS = 15_000;

interface DiscoveryStepProps {
  /** Goes to Home. The search goes on, and what it found shows at the next start. */
  onLeave: () => void;
  onDone: () => void;
  finishing: boolean;
}

/** Hestia looks through the inbox that the member just connected, and shows their own things as it finds them. */
export function DiscoveryStep({ onLeave, onDone, finishing }: DiscoveryStepProps) {
  // Here, because the phone tells the member when an area is ready.
  usePushNotifications();
  const { data: discovery } = useDiscoveryStatus();
  const start = useStartOnce(discovery?.steps.length === 0);
  const finds = useFinds();
  useLookAgain();

  if (start.isError) {
    return (
      <StepScreen
        title="That didn’t start"
        onSkip={onDone}
        actions={<Button label="Try again" onPress={() => start.mutate()} loading={start.isPending} />}
      >
        <StepError>{messageOf(start.error, 'Hestia couldn’t look through your email just now.')}</StepError>
      </StepScreen>
    );
  }
  const found = inWords(finds);
  if (!discovery || discovery.steps.length === 0 || isDiscoveryRunning(discovery)) {
    return (
      <StepScreen
        title="Having a look…"
        intro="This takes a while. You can close the app, and we’ll let you know."
        actions={<Button label="Go to Home" onPress={onLeave} />}
      >
        {found || finds.house?.pictureMadeAt ? <FindsPicture finds={finds} /> : <FlameLoader />}
      </StepScreen>
    );
  }
  const unfinished = discovery.steps.filter((step) => step.status === 'FAILED').map((step) => step.name.toLowerCase());
  return (
    <StepScreen
      title={found ? 'Look familiar?' : 'Not much in there'}
      intro={found ?? 'Hestia didn’t find any bills, cars or insurance. You can add them yourself, or just tell it in a chat.'}
      actions={<Button label="Go to Home" onPress={onDone} loading={finishing} />}
    >
      <StepError>{unfinished.length > 0 ? `Hestia didn’t get through ${unfinished.join(', ')}. You can try again from Home.` : null}</StepError>
      <FindsPicture finds={finds} />
    </StepScreen>
  );
}

/** Starts the search one time, when there was none: the member asked for it when they connected the inbox. */
function useStartOnce(notStarted: boolean) {
  const start = useStartDiscovery();
  const asked = useRef(false);
  const { mutate } = start;
  useEffect(() => {
    if (!notStarted || asked.current) return;
    asked.current = true;
    mutate();
  }, [notStarted, mutate]);
  return start;
}

function useLookAgain() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const timer = setInterval(() => void queryClient.invalidateQueries({ queryKey: queryKeys.areas.all }), LOOK_AGAIN_MS);
    return () => clearInterval(timer);
  }, [queryClient]);
}
