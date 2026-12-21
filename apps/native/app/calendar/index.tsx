import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  useCalendarWeek,
  useUpcomingDates,
  type CalendarWeekEvent,
  type UpcomingDate,
} from '@meals_client/core';
import { useAreas } from '../../components/hestia/areas';
import { AreaScreen } from '../../components/hestia/AreaScreen';
import { daysUntil, DUE_SOON_DAYS } from '../../components/hestia/dates';
import { CalendarIcon } from '../../components/hestia/icons';
import { Card, Mark, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { hestia } from '../../theme/hestia';

/**
 * The Calendar area: one agenda. Today comes first, then each day that has something: events from every member's
 * chosen calendars this week, and the dates that the other areas hold (MOTs, renewals and the agent-made areas' dates).
 */
export default function CalendarScreen() {
  const week = useCalendarWeek();
  const upcoming = useUpcomingDates();
  const days = useMemo(() => agenda(week.data?.events ?? [], upcoming.data ?? []), [week.data, upcoming.data]);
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
      sourceNote="Events are from the household's Google calendars, for the next 7 days. Dates from the other areas are for the next 90 days."
    >
      {week.data && week.data.membersNotIncluded.length > 0 ? (
        <HText style={styles.note}>
          Not included: {week.data.membersNotIncluded.join(', ')}. Their calendars could not be read. They can link
          Google in Household.
        </HText>
      ) : null}
      {upcoming.isError ? (
        <HText style={styles.note}>Could not load the dates from the other areas. Pull down to try again.</HText>
      ) : null}
      <Card label="Agenda">
        {days.map((day) => <DayRow key={day.date} day={day} />)}
      </Card>
    </AreaScreen>
  );
}

/** One day: its date at the left, and beside it what happens. */
function DayRow({ day }: { day: Day }) {
  const days = daysUntil(day.date);
  const [year, month, date] = day.date.split('-').map(Number);
  const local = new Date(year, month - 1, date);
  const part = (options: Intl.DateTimeFormatOptions) => local.toLocaleDateString('en-GB', options);
  const near = days <= DUE_SOON_DAYS && day.dates.length > 0;
  return (
    <View style={styles.day}>
      <View style={styles.date} accessibilityLabel={part({ weekday: 'long', day: 'numeric', month: 'long' })}>
        <HText style={styles.weekday}>{days === 0 ? 'Today' : part({ weekday: 'short' })}</HText>
        <HText style={[styles.dayNumber, days < 0 ? styles.late : near && styles.near]}>{date}</HText>
        <HText style={styles.month}>{part({ month: 'short' })}</HText>
      </View>
      <View style={styles.items}>
        {day.events.map((event, index) => (
          <Row
            key={`${event.title}-${index}`}
            mark={<Mark icon={<CalendarIcon size={20} color={hestia.colors.stone} />} />}
            title={event.title}
            detail={[event.allDay || !event.start ? 'All day' : timeOf(event.start), event.members.join(', ')].join(' · ')}
          />
        ))}
        {day.dates.map((date) => <DateRow key={`${date.area}-${date.title}`} date={date} late={days < 0} />)}
        {day.events.length + day.dates.length === 0 ? <HText style={styles.nothing}>Nothing planned</HText> : null}
      </View>
    </View>
  );
}

function DateRow({ date, late }: { date: UpcomingDate; late: boolean }) {
  const area = useAreas().find((candidate) => candidate.key === date.area);
  return (
    <Row
      mark={<Mark icon={area ? <area.Icon size={20} /> : <CalendarIcon size={20} color={hestia.colors.stone} />} />}
      title={date.title}
      detail={[date.areaName, date.estimated ? 'estimated' : null].filter(Boolean).join(' · ')}
      state={late ? 'Overdue' : null}
      tone="problem"
    />
  );
}

type Day = { date: string; events: CalendarWeekEvent[]; dates: UpcomingDate[] };

/** Today, and every other day that has an event or a date, soonest first. Each day keeps the server's order. */
function agenda(events: CalendarWeekEvent[], dates: UpcomingDate[]): Day[] {
  const days = new Map<string, Day>();
  const dayOf = (date: string) => {
    if (!days.has(date)) days.set(date, { date, events: [], dates: [] });
    return days.get(date)!;
  };
  dayOf(isoDate(new Date()));
  for (const event of events) if (event.start) dayOf(isoDate(new Date(event.start))).events.push(event);
  for (const date of dates) dayOf(date.date).dates.push(date);
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** A local calendar day as an ISO date. An all-day event's start is midnight, so it lands on its own day. */
function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function timeOf(start: string): string {
  return new Date(start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  day: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: hestia.colors.rule },
  date: { width: 60, alignItems: 'center', paddingVertical: 9 },
  weekday: { fontSize: 12, lineHeight: 15, color: hestia.colors.muted },
  dayNumber: { fontFamily: hestia.fonts.semiBold, fontSize: 20, lineHeight: 24 },
  near: { color: hestia.colors.emberDeep },
  late: { color: hestia.colors.problem },
  month: { fontSize: 12, lineHeight: 15, color: hestia.colors.muted },
  /** The first item's line slides under the day's line, as in a card. */
  items: { flex: 1, minWidth: 0, marginTop: -1 },
  nothing: { marginVertical: 'auto', paddingHorizontal: 14, fontSize: 14, color: hestia.colors.muted },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
});
