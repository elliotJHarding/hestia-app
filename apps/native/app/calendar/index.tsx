import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useCalendarProposals, useComingUp, useTodos, useUpcomingDates, type Todo, type UpcomingDate } from '@meals_client/core';
import { EventRows } from '../../components/calendar/EventRow';
import { NotIncluded } from '../../components/calendar/NotIncluded';
import { useAreas } from '../../components/hestia/areas';
import { AreaScreen } from '../../components/hestia/AreaScreen';
import { CalendarProposals } from '../../components/hestia/CalendarProposals';
import { dateRange, shortDate } from '../../components/hestia/dates';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { isOpen } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * Coming up: what the household must know about or sort out, not a calendar. Decisions first, then the events of the
 * next two weeks that are not routine, then the dates that the other areas hold.
 */
export default function ComingUpScreen() {
  const router = useRouter();
  const comingUp = useComingUp();
  const upcoming = useUpcomingDates();
  const { data: proposals = [] } = useCalendarProposals();
  const { data: todos = [] } = useTodos();
  const notIncluded = comingUp.data?.membersNotIncluded ?? [];
  const events = comingUp.data?.events.filter((event) => event.notable) ?? [];
  const dates = (upcoming.data ?? []).filter((date) => !todos.some((todo) => isOpen(todo) && isAbout(todo, date)));
  const isQuiet = events.length === 0 && proposals.length === 0 && notIncluded.length === 0;
  const refetch = () => {
    void comingUp.refetch();
    void upcoming.refetch();
  };

  return (
    <AreaScreen
      areaKey="calendar"
      title="Coming up"
      loading={comingUp.isLoading}
      error={comingUp.isError ? { message: 'Could not load your calendars.', retry: refetch } : undefined}
      onRefresh={refetch}
      refreshing={comingUp.isRefetching || upcoming.isRefetching}
    >
      <CalendarProposals />
      {isQuiet ? <HText style={styles.quiet}>A quiet two weeks. Nothing to sort out.</HText> : null}
      {events.length > 0 ? (
        <Card label="Next two weeks">
          <EventRows events={events} />
        </Card>
      ) : null}
      <NotIncluded members={notIncluded} />
      {dates.length > 0 ? (
        <Card label="Further ahead">
          {dates.map((date) => <DateRow key={`${date.area}-${date.title}-${date.date}`} date={date} />)}
        </Card>
      ) : null}
      {upcoming.isError ? (
        <HText style={styles.note}>Could not load the dates from the other areas. Pull down to try again.</HText>
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/calendar/all')}
        style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      >
        <HText style={styles.linkLabel}>All events</HText>
      </Pressable>
    </AreaScreen>
  );
}

function DateRow({ date }: { date: UpcomingDate }) {
  const router = useRouter();
  const href: Href | undefined = useAreas().find((area) => area.key === date.area)?.href;
  return (
    <Row
      title={date.title}
      state={date.estimated ? `about ${shortDate(date.date)}` : dateRange(date.date, date.endsOn)}
      onPress={href ? () => router.push(href) : undefined}
      accessibilityHint={`Opens ${date.areaName}`}
    />
  );
}

/** Home already asks for this date: the todo has the same day, and it is about an item in the same area. */
function isAbout(todo: Todo, date: UpcomingDate): boolean {
  const itemInArea: Record<string, string | null | undefined> = {
    cars: todo.vehicleId,
    insurance: todo.policyId,
    house: todo.houseItemId,
    bills: todo.billId,
    holidays: todo.tripId,
  };
  return todo.dueOn === date.date && Boolean(itemInArea[date.area]);
}

const styles = StyleSheet.create({
  quiet: { paddingVertical: 8, fontSize: 17, lineHeight: 24, color: hestia.colors.inkSoft },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  link: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  linkLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  pressed: { opacity: 0.7 },
});
