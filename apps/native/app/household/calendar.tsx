import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  queryKeys,
  useCalendarAuthorized,
  useCalendarManagement,
  useConnectCalendar,
  type CalendarNote,
} from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { CalendarSwatch, USE_LABEL } from '../../components/calendar/calendarUse';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { RowButton } from '../../components/household/controls';
import { messageOf } from '../../components/profile/messageOf';
import { useGoogleAccess } from '../../components/profile/useGoogleAccess';
import { canConnectGoogle, SignInCancelledError } from '../../platform/googleAuth';
import { hestia } from '../../theme/hestia';

/**
 * The member's Google Calendar: the connection, and what Hestia does with each calendar. Hestia works that out by itself
 * when it may add events, and the member can change it here.
 */
export default function CalendarConnectionScreen() {
  const { data: authorized } = useCalendarAuthorized();
  const { data: management } = useCalendarManagement();
  const { connect, connecting, error } = useConnectGoogleCalendar();
  const connectButton = (label: string) =>
    canConnectGoogle ? <RowButton label={label} onPress={connect} loading={connecting} /> : null;

  return (
    <DetailScreen title="Google Calendar" home="/household">
      {authorized === false ? (
        <Card label="Connection">
          <Row title="Not connected" detail="See what’s coming up and add events" action={connectButton('Connect')} />
        </Card>
      ) : null}
      {authorized && management ? (
        <Card label="What Hestia can do">
          {management.managed ? (
            <Row title="Add events" detail="Asks before changing yours" state="On" />
          ) : (
            <Row title="Add events" detail="Asks before changing yours" action={connectButton('Turn on')} />
          )}
        </Card>
      ) : null}
      {error ? <HText accessibilityLiveRegion="polite" style={styles.error}>{error}</HText> : null}
      {authorized && management ? <Calendars calendars={management.calendars} /> : null}
    </DetailScreen>
  );
}

/** Asks Google for the calendar. A sign-in does not ask for it. */
function useConnectGoogleCalendar() {
  const queryClient = useQueryClient();
  const askGoogle = useGoogleAccess();
  const connectCalendar = useConnectCalendar();
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    setError(null);
    setConnecting(true);
    try {
      await connectCalendar.mutateAsync(await askGoogle('calendar'));
      await queryClient.invalidateQueries({ queryKey: queryKeys.calendar.list });
    } catch (e) {
      if (!(e instanceof SignInCancelledError)) {
        setError(messageOf(e, 'Couldn’t connect your calendar. Please try again.'));
      }
    } finally {
      setConnecting(false);
    }
  };
  return { connect, connecting, error };
}

/** What Hestia does with each calendar. The member changes it on the calendar's own screen. */
function Calendars({ calendars }: { calendars: CalendarNote[] }) {
  const router = useRouter();
  if (calendars.length === 0) return <HText style={styles.empty}>No calendars to show.</HText>;
  return (
    <Card label="Calendars">
      {calendars.map(({ id, name, colour, purpose, use }) => (
        <Row
          key={id}
          mark={<CalendarSwatch colour={colour} />}
          title={name}
          detail={use === 'IGNORED' ? null : purpose}
          state={use ? USE_LABEL[use] : 'Not set'}
          onPress={() => router.push({ pathname: '/household/calendars/[id]', params: { id } })}
        />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { color: hestia.colors.muted },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
