import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import type { Calendar } from '@elliotJHarding/meals-api';
import {
  queryKeys,
  useCalendarAuthorized,
  useCalendars,
  useUpdateActiveCalendars,
} from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { credentialProvider } from '../../platform/nativePlatform';
import { SignInCancelledError } from '../../platform/googleAuth';
import { AppText } from '../ui';
import { RowAction, RowStatus, SettingsRow, SettingsSection } from './SettingsList';

/**
 * The Google connection block: the offline-grant status and the calendars the
 * week reads. The calendar list folds away behind Choose, because a member
 * rarely changes it. It centres on the offline grant, because the nightly sweep and
 * the invalid_grant re-auth surface depend on it.
 *
 * Status is core's useCalendarAuthorized — tri-state like web: undefined while
 * in flight (render no dot yet), then a boolean. Any error maps to false (not
 * connected), the same offline-grant signal the server marks on invalid_grant.
 * useCalendars runs only once authorised; useUpdateActiveCalendars toggles the
 * active flag optimistically.
 *
 * Reconnect differs from web by platform: web full-page redirects to a consent
 * URL (useCalendarAuthUrl + window.location). Native has no DOM and no
 * in-app-browser dependency; instead it re-runs the same offline-grant Google
 * sign-in the login screen uses (credentialProvider.obtainCredential requests
 * the calendar + Gemini scopes with offlineAccess), then invalidates the
 * calendar queries so the status and list refresh. This re-establishes exactly
 * the grant the nightly sweep needs.
 */
export function GoogleConnectionSection() {
  const queryClient = useQueryClient();
  const { data: authorized } = useCalendarAuthorized();
  const { data: calendars = [] } = useCalendars(authorized === true);
  const updateActiveCalendars = useUpdateActiveCalendars();

  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);

  const onReconnect = async () => {
    setConnectError(null);
    setConnecting(true);
    try {
      await credentialProvider!.obtainCredential();
      // The grant is re-established server-side; refresh both calendar queries
      // so the status dot and the list reflect it.
      await queryClient.invalidateQueries({ queryKey: queryKeys.calendar.authorized });
      await queryClient.invalidateQueries({ queryKey: queryKeys.calendar.list });
    } catch (e) {
      if (e instanceof SignInCancelledError) return;
      setConnectError('Could not reconnect Google. Please try again.');
    } finally {
      setConnecting(false);
    }
  };

  const onToggle = (calendar: Calendar) => {
    // Pass the full intended list (toggle applied); the mutation writes it
    // optimistically into the cache and reverts on failure.
    const updated = calendars.map((c) =>
      c.id === calendar.id ? { ...c, active: !c.active } : c,
    );
    updateActiveCalendars.mutate(updated);
  };

  const shown = calendars.filter((calendar) => calendar.active).length;

  return (
    <SettingsSection label="Calendar" hint={connectError ?? undefined}>
      {authorized === false ? (
        <SettingsRow
          title="Google Calendar"
          detail="Not connected. Reconnect so the week can show your calendar."
          trailing={<RowAction label="Reconnect" onPress={onReconnect} loading={connecting} />}
        />
      ) : (
        <SettingsRow
          title="Google Calendar"
          detail={describeCalendars(authorized, calendars.length, shown)}
          trailing={
            calendars.length > 0 ? (
              <RowAction
                label={choosing ? 'Done' : 'Choose'}
                variant="text"
                onPress={() => setChoosing(!choosing)}
              />
            ) : authorized ? (
              <RowStatus label="Connected" ok />
            ) : null
          }
        />
      )}
      {choosing
        ? calendars.map((calendar, index) => (
            <Pressable
              key={calendar.id ?? index}
              accessibilityRole="switch"
              accessibilityState={{ checked: !!calendar.active }}
              onPress={() => onToggle(calendar)}
              style={styles.calendarRow}
            >
              <View style={[styles.swatch, { backgroundColor: calendar.colour ?? hestia.colors.rule }]} />
              <AppText variant="body" style={styles.calendarName} numberOfLines={1}>
                {calendar.name ?? 'Calendar'}
              </AppText>
              <View style={[styles.toggle, calendar.active ? styles.toggleOn : styles.toggleOff]}>
                <View style={[styles.knob, calendar.active ? styles.knobOn : styles.knobOff]} />
              </View>
            </Pressable>
          ))
        : null}
    </SettingsSection>
  );
}

function describeCalendars(authorized: boolean | undefined, total: number, shown: number): string | undefined {
  if (authorized === undefined) return undefined;
  if (total === 0) return 'Connected. No calendars found on your Google account.';
  return `Connected. Hestia reads ${shown} of ${total} calendars.`;
}

const styles = StyleSheet.create({
  calendarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hestia.spacing.md,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  calendarName: { flex: 1 },
  toggle: { width: 40, height: 24, borderRadius: 12, padding: 2, justifyContent: 'center' },
  toggleOn: { backgroundColor: hestia.colors.ink },
  toggleOff: { backgroundColor: hestia.colors.field },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: hestia.colors.surface },
  knobOn: { alignSelf: 'flex-end' },
  knobOff: { alignSelf: 'flex-start' },
});
