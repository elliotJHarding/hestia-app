import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  useCalendarWeek,
  useUpcomingDates,
  type CalendarWeekEvent,
  type UpcomingDate,
} from '@meals_client/core';
import { AreaScreen } from '../../components/hestia/AreaScreen';
import { dueDate, shortDate } from '../../components/hestia/dates';
import { HText, SectionLabel } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

/**
 * The Calendar area: today and the rest of this week from every member's chosen calendars,
 * then the dates that the other areas hold (MOTs, renewals and the agent-made areas' dates).
 */
export default function CalendarScreen() {
  const week = useCalendarWeek();
  const upcoming = useUpcomingDates();
  const days = useMemo(() => byDay(week.data?.events ?? [], week.data?.from), [week.data]);
  const [today, ...laterDays] = days;
  const refetch = () => {
    void week.refetch();
    void upcoming.refetch();
  };

  return (
    <AreaScreen
      areaKey="calendar"
      title="Calendar"
      loading={week.isLoading}
      error={week.isError ? { message: 'Could not load this week.', retry: refetch } : undefined}
      onRefresh={refetch}
      refreshing={week.isRefetching || upcoming.isRefetching}
      sourceNote="From the calendars each member chose in Household, and the dates in the other areas."
    >
      {week.data && week.data.membersNotIncluded.length > 0 ? (
        <HText style={styles.note}>
          Not included: {week.data.membersNotIncluded.join(', ')}. Their calendars could not be read. They can link
          Google in Household.
        </HText>
      ) : null}

      {today ? (
        <View style={styles.section}>
          <SectionLabel>Today</SectionLabel>
          <EventsCard events={today.events} empty="Nothing in the calendars today." />
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionLabel>This week</SectionLabel>
        <View style={styles.card}>
          {laterDays.map((day, index) => (
            <View key={day.date} style={[styles.day, index > 0 && styles.rule]}>
              <HText style={styles.dayName}>{dayName(day.date)}</HText>
              {day.events.length === 0 ? (
                <HText style={styles.muted}>Nothing planned</HText>
              ) : (
                day.events.map((event, eventIndex) => <EventLine key={`${event.title}-${eventIndex}`} event={event} />)
              )}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionLabel>Coming up</SectionLabel>
        {upcoming.isError ? (
          <HText style={styles.note}>Could not load the dates from the other areas. Pull down to try again.</HText>
        ) : (
          <UpcomingCard dates={upcoming.data ?? []} />
        )}
      </View>
    </AreaScreen>
  );
}

function EventsCard({ events, empty }: { events: CalendarWeekEvent[]; empty: string }) {
  return (
    <View style={[styles.card, styles.day]}>
      {events.length === 0 ? <HText style={styles.muted}>{empty}</HText> : null}
      {events.map((event, index) => <EventLine key={`${event.title}-${index}`} event={event} />)}
    </View>
  );
}

function EventLine({ event }: { event: CalendarWeekEvent }) {
  return (
    <View style={styles.event}>
      <HText style={styles.time}>{event.allDay || !event.start ? 'All day' : timeOf(event.start)}</HText>
      <View style={styles.eventText}>
        <HText>{event.title}</HText>
        <HText style={styles.muted}>{event.members.join(', ')}</HText>
      </View>
    </View>
  );
}

function UpcomingCard({ dates }: { dates: UpcomingDate[] }) {
  if (dates.length === 0) {
    return (
      <View style={[styles.card, styles.day]}>
        <HText style={styles.muted}>No dates due in the next 90 days.</HText>
      </View>
    );
  }
  return (
    <View style={styles.card}>
      {dates.map((date, index) => {
        const due = dueDate(date.date);
        return (
          <View key={`${date.area}-${date.title}-${date.date}`} style={[styles.upcoming, index > 0 && styles.rule]}>
            <View style={styles.eventText}>
              <HText>{date.title}</HText>
              <HText style={styles.muted}>{date.areaName}</HText>
            </View>
            <HText style={due.tone === 'later' ? styles.dateLater : styles.dateSoon}>
              {due.tone === 'later' ? shortDate(date.date) : due.text}
            </HText>
          </View>
        );
      })}
    </View>
  );
}

type Day = { date: string; events: CalendarWeekEvent[] };

/** Every day from the week's first day to its seventh, each with its events, in the server's order. */
function byDay(events: CalendarWeekEvent[], from: string | undefined): Day[] {
  if (!from) return [];
  const [year, month, day] = from.split('-').map(Number);
  return Array.from({ length: 7 }, (_, offset) => {
    const date = isoDate(new Date(year, month - 1, day + offset));
    return { date, events: events.filter((event) => event.start && isoDate(new Date(event.start)) === date) };
  });
}

/** A local calendar day as an ISO date. An all-day event's start is midnight, so it lands on its own day. */
function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dayName(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
}

function timeOf(start: string): string {
  return new Date(start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  section: { gap: hestia.spacing.sm },
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  day: { paddingVertical: 11, paddingHorizontal: 14, gap: 8 },
  rule: { borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  dayName: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  event: { flexDirection: 'row', gap: hestia.spacing.md },
  time: { width: 52, fontSize: 13, color: hestia.colors.muted, paddingTop: 1 },
  eventText: { flex: 1 },
  upcoming: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hestia.spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  dateSoon: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.emberDeep },
  dateLater: { fontSize: 14, color: hestia.colors.inkSoft },
  muted: { fontSize: 13, color: hestia.colors.muted },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
});
