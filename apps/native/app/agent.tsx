import { useRouter } from 'expo-router';
import { AgentStep } from '../components/onboarding/AgentStep';

/** Connects, tests or re-keys the household's agent outside the first steps, from Home or Household. */
export default function AgentScreen() {
  const router = useRouter();
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return <AgentStep onNext={leave} skipLabel="Close" doneLabel="Done" manage />;
}
