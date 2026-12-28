import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useDiscoveryStatus, useFinishWelcome, useHouse, useHouseholdStatus, useMailConnection } from '@meals_client/core';
import { AddressStep } from '../components/onboarding/AddressStep';
import { AgentStep } from '../components/onboarding/AgentStep';
import { DiscoveryStep } from '../components/onboarding/DiscoveryStep';
import { InboxStep } from '../components/onboarding/InboxStep';
import { LoadingState, Screen } from '../components/ui';

type Step = 'address' | 'agent' | 'inbox' | 'discovery';

/**
 * The first steps in Hestia: the address, the agent, the inbox, and what Hestia finds there. The member can skip each one. What
 * the household has already decides where the member starts, so a member who comes back, also from Microsoft's page,
 * goes on from the same step.
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const household = useHouseholdStatus();
  const house = useHouse();
  const mail = useMailConnection();
  const discovery = useDiscoveryStatus();
  const finish = useFinishWelcome();
  const [skipped, setSkipped] = useState<Step[]>([]);
  // Once open, the agent's step stays until the member leaves it, so that they see the tests pass.
  const agentStepOpened = useRef(false);

  if ([household, house, mail, discovery].some((query) => query.isLoading)) {
    return <Screen><LoadingState /></Screen>;
  }

  const agentReady = household.data?.agentReady === true;
  const connected = mail.data?.connected === true;
  agentStepOpened.current ||= !agentReady;
  // With no agent, nothing can read the inbox yet: Home offers it later.
  const open: Record<Step, boolean> = {
    address: !house.data,
    agent: agentStepOpened.current,
    inbox: agentReady && !connected,
    discovery: agentReady && connected,
  };
  const step = (Object.keys(open) as Step[]).find((one) => open[one] && !skipped.includes(one));
  const skip = (one: Step) => () => setSkipped([...skipped, one]);

  /** The next step depends on the agent that the member connected a moment ago. */
  const afterAgent = async () => {
    await household.refetch();
    skip('agent')();
  };

  const goHome = () => router.replace('/');
  const done = async () => {
    try {
      await finish.mutateAsync();
    } catch {
      // Hestia shows these steps again at the next start. Home still opens.
    }
    goHome();
  };

  switch (step) {
    case 'address':
      return <AddressStep onNext={skip('address')} />;
    case 'agent':
      return <AgentStep onNext={afterAgent} />;
    case 'inbox':
      return <InboxStep onNext={skip('inbox')} />;
    case 'discovery':
      return <DiscoveryStep onLeave={goHome} onDone={done} finishing={finish.isPending} />;
    case undefined:
      return <Done onDone={done} />;
  }
}

/** No step is left: goes to Home at once. */
function Done({ onDone }: { onDone: () => Promise<void> }) {
  const left = useRef(false);
  useEffect(() => {
    if (left.current) return;
    left.current = true;
    void onDone();
  }, [onDone]);
  return <Screen><LoadingState /></Screen>;
}
