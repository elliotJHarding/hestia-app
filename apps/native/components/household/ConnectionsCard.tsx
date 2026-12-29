import type { ReactNode } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Platform } from 'react-native';
import {
  useAgentConnection,
  useCalendarAuthorized,
  useMailConnection,
  useMailWatch,
  useWebJobs,
  type AgentState,
} from '@meals_client/core';
import type { Pairing } from '@meals_client/live';
import { useRunnerPairing } from '../../platform/runnerPairing';
import { CalendarIcon, FlameMark, MailIcon } from '../hestia/icons';
import { Card, Mark, Row } from '../hestia/Row';
import type { StatusTone } from '../hestia/Status';

interface ConnectionState {
  label: string;
  tone: StatusTone;
}

const CONNECTED: ConnectionState = { label: 'Connected', tone: 'ok' };
const NOT_CONNECTED: ConnectionState = { label: 'Connect', tone: 'soon' };

const AGENT_STATE: Record<AgentState, ConnectionState> = {
  NONE: NOT_CONNECTED,
  WAITING: { label: 'Waiting', tone: 'soon' },
  SETTING_UP: { label: 'Waiting', tone: 'soon' },
  CHECKING: { label: 'Testing…', tone: 'ok' },
  FAILED: { label: 'Connection failed', tone: 'problem' },
  CONNECTED,
};

/** What Hestia is connected to, and whether each connection works. The household shares the agent; the rest is the member's own. */
export function ConnectionsCard() {
  const { data: agent } = useAgentConnection();
  const { data: seesCalendar } = useCalendarAuthorized();
  const { data: mail } = useMailConnection();
  const { data: watch } = useMailWatch(mail?.connected === true);

  const { data: webJobs } = useWebJobs();
  const { data: pairing } = useRunnerPairing();

  const mailName = mail?.connected ? (mail.provider === 'OUTLOOK' ? 'Outlook' : 'Gmail') : 'Email';
  return (
    <Card label="Connections">
      <Connection
        icon={<FlameMark size={22} />}
        title="AI agent"
        detail="Shared by your household"
        state={agent && AGENT_STATE[agent.state]}
        href="/agent"
      />
      {webJobs?.available ? (
        <Connection
          icon={<FlameMark size={22} />}
          title="Hestia’s browser"
          detail="Does todos on websites"
          state={browserState(pairing)}
          href="/household/browser"
        />
      ) : null}
      <Connection
        icon={<CalendarIcon />}
        title="Google Calendar"
        detail="Your own account"
        state={seesCalendar === undefined ? undefined : seesCalendar ? CONNECTED : NOT_CONNECTED}
        href="/household/calendar"
      />
      <Connection
        icon={<MailIcon />}
        title={mailName}
        detail={mail?.address ?? 'Your own account'}
        state={mail && mailState(mail.connected, watch?.accessLost === true)}
        href="/household/inbox"
      />
    </Card>
  );
}

/** Only a phone pairs, so on the web the row has no state. */
function browserState(pairing: Pairing | null | undefined): ConnectionState | undefined {
  if (Platform.OS === 'web' || pairing === undefined) return undefined;
  return pairing ? CONNECTED : { label: 'Pair this phone', tone: 'soon' };
}

function mailState(connected: boolean, accessLost: boolean): ConnectionState {
  if (!connected) return NOT_CONNECTED;
  return accessLost ? { label: 'Reconnect', tone: 'problem' } : CONNECTED;
}

function Connection({ icon, title, detail, state, href }: {
  icon: ReactNode;
  title: string;
  detail: string;
  /** Undefined until it is known. */
  state?: ConnectionState;
  href: Href;
}) {
  const router = useRouter();
  return (
    <Row
      mark={<Mark logo={title} icon={icon} />}
      title={title}
      detail={detail}
      state={state?.label}
      tone={state?.tone}
      onPress={() => router.push(href)}
    />
  );
}
