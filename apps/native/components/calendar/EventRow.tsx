import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ComingUpEvent, EventCalendar } from '@meals_client/core';
import { FlameMark } from '../hestia/icons';
import { HText } from '../hestia/Text';
import { hestia } from '../../theme/hestia';
import { dayOf, isoDay, timeText } from './eventTime';

/** Events by day. The day shows once, beside its first event. */
export function EventRows({ events }: { events: ComingUpEvent[] }) {
  return events.map((event, index) => {
    const day = isoDay(dayOf(event));
    const isFirstOfDay = index === 0 || isoDay(dayOf(events[index - 1])) !== day;
    return <EventRow key={event.id} event={event} showDay={isFirstOfDay} />;
  });
}

/** One event: a dot in its Google Calendar colour, its title, and at most one short line. The rest is on its own screen. */
function EventRow({ event, showDay }: { event: ComingUpEvent; showDay: boolean }) {
  const router = useRouter();
  const day = dayOf(event);
  const detail = [timeText(event), event.clashesWith && `same time as ${event.clashesWith}`].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[
        day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
        event.title,
        detail,
        calendarNames(event.calendars),
        event.addedByHestia ? 'Added by Hestia' : null,
      ].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/calendar/event', params: { id: event.id } })}
      style={({ pressed }) => [styles.row, showDay && styles.newDay, pressed && styles.pressed]}
    >
      <View style={styles.day}>
        {showDay ? (
          <>
            <HText style={styles.weekday}>{day.toLocaleDateString('en-GB', { weekday: 'short' })}</HText>
            <HText style={styles.date}>{day.getDate()}</HText>
          </>
        ) : null}
      </View>
      <View style={styles.text}>
        <View style={styles.titleLine}>
          <CalendarDots calendars={event.calendars} />
          <HText style={styles.title}>{event.title}</HText>
        </View>
        {detail ? <HText style={styles.detail}>{detail}</HText> : null}
      </View>
      {event.clashesWith ? <HText style={styles.clash}>Clash</HText> : null}
      {event.addedByHestia ? <FlameMark size={16} /> : null}
    </Pressable>
  );
}

/** One dot for each calendar that holds the event, in the colour that the member knows from Google Calendar. */
export function CalendarDots({ calendars }: { calendars: EventCalendar[] }) {
  return (
    <View style={styles.dots}>
      {calendars.map(({ name, colour }) => (
        <View key={name} style={[styles.dot, { backgroundColor: colour ?? hestia.colors.stoneLight }]} />
      ))}
    </View>
  );
}

export const calendarNames = (calendars: EventCalendar[]) => calendars.map(({ name }) => name.trim()).join(' and ');

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingVertical: 9, paddingHorizontal: 14 },
  newDay: { borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  pressed: { opacity: 0.7 },
  day: { width: 34, alignItems: 'center' },
  weekday: { fontSize: 12, lineHeight: 15, color: hestia.colors.muted },
  date: { fontFamily: hestia.fonts.semiBold, fontSize: 20, lineHeight: 24 },
  text: { flex: 1, minWidth: 0, gap: 1 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1, fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  clash: { fontSize: 13, color: hestia.colors.emberDeep },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
