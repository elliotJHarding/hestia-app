import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import type { Calendar } from '@elliotJHarding/meals-api';
import {
  queryKeys,
  useCalendarAuthorized,
  useCalendarManagement,
  useCalendars,
  useConnectCalendar,
  useUpdateActiveCalendars,
  type CalendarNote,
  type CalendarUse,
} from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { Card, LinkRow, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { RowButton, RowSwitch } from '../../components/household/controls';
import { messageOf } from '../../components/profile/messageOf';
import { useGoogleAccess } from '../../components/profile/useGoogleAccess';
import { canConnectGoogle, SignInCancelledError } from '../../platform/googleAuth';
import { hestia } from '../../theme/hestia';

/**
 * The member's Google Calendar. Until Hestia manages it, the member switches each calendar on or off. Afterwards Hestia
 * works out what each calendar is for, and the member corrects it in a chat.
 */
export default function CalendarConnectionScreen() {
  const { data: authorized } = useCalendarAuthorized();
  const { data: management } = useCalendarManagement();
  const { connect, connecting, error } = useConnectGoogleCalendar();
  const notes = management?.calendars ?? [];
  const connectButton = (label: string) =>
    canConnectGoogle ? <RowButton label={label} onPress={connect} loading={connecting} /> : null;

  return (
    <DetailScreen title="Google Calendar" home="/household">
      {authorized === false ? (
        <Card label="Connection">
          <Row title="Not connected" detail={MANAGED_DETAIL} action={connectButton('Connect')} />
        </Card>
      ) : null}
      {authorized && management ? (
        <Card label="What Hestia can do">
          {management.managed ? (
            <Row title="Hestia can add events" detail="It asks before changing yours." state="On" />
          ) : (
            <Row title="Let Hestia add events" detail="It asks before changing yours." action={connectButton('Turn on')} />
          )}
        </Card>
      ) : null}
      {error ? <HText accessibilityLiveRegion="polite" style={styles.error}>{error}</HText> : null}
      {authorized && management ? (notes.length > 0 ? <ManagedCalendars notes={notes} /> : <CalendarChoice />) : null}
    </DetailScreen>
  );
}

const MANAGED_DETAIL = 'Hestia can see what’s coming up and add events. It asks before changing yours.';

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

const USE_LABEL: Record<CalendarUse, string> = {
  EVENTS: 'Reads and adds',
  READ_ONLY: 'Only reads',
  IGNORED: 'Not used',
};

/** What Hestia thinks each calendar is for. */
function ManagedCalendars({ notes }: { notes: CalendarNote[] }) {
  const router = useRouter();
  return (
    <Card label="Calendars">
      {notes.map(({ id, name, purpose, use }) => (
        <Row key={id} title={name} detail={use === 'IGNORED' ? null : purpose} state={USE_LABEL[use]} />
      ))}
      <LinkRow label="Correct this in a chat" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new' } })} />
    </Card>
  );
}

/** The calendars that Hestia reads, which the member chooses. */
function CalendarChoice() {
  const { data: calendars, isLoading } = useCalendars(true);
  const updateActiveCalendars = useUpdateActiveCalendars();
  if (isLoading || !calendars) return null;
  if (calendars.length === 0) return <HText style={styles.empty}>No calendars found in your Google account.</HText>;

  // The mutation takes the whole list, and puts it back when it fails.
  const setActive = (changed: Calendar, active: boolean) =>
    updateActiveCalendars.mutate(calendars.map((one) => (one.id === changed.id ? { ...one, active } : one)));

  return (
    <Card label="Calendars that Hestia reads">
      {calendars.map((calendar, index) => {
        const name = calendar.name ?? 'Calendar';
        return (
          <Row
            key={calendar.id ?? index}
            mark={<View style={[styles.swatch, { backgroundColor: calendar.colour ?? hestia.colors.rule }]} />}
            title={name}
            state={calendar.active ? 'Hestia reads it' : 'Not used'}
            action={
              <View style={styles.switch}>
                <RowSwitch label={`Hestia reads ${name}`} on={!!calendar.active} onChange={(on) => setActive(calendar, on)} />
              </View>
            }
          />
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  swatch: { width: 14, height: 14, borderRadius: 4 },
  switch: { marginLeft: hestia.spacing.sm },
  empty: { color: hestia.colors.muted },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
