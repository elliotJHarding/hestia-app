import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useComingUp, useHideEventTitle, type ComingUpEvent } from '@meals_client/core';
import { CalendarDots, calendarNames } from '../../components/calendar/EventRow';
import { fullTime } from '../../components/calendar/eventTime';
import { HelpTopBar, helpStyles } from '../../components/hestia/Help';
import { FlameMark } from '../../components/hestia/icons';
import { Card, LinkRow } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { messageOf } from '../../components/profile/messageOf';
import { hestia } from '../../theme/hestia';

/** One event: what its row leaves out, and the ways to change it. Google Calendar is the place to edit it. */
export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading } = useComingUp();
  const event = data?.events.find((candidate) => candidate.id === id);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={helpStyles.screen}>
      <ScrollView contentContainerStyle={helpStyles.content}>
        <HelpTopBar backLabel="Coming up" fallback="/calendar" saved={false} />
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
        {!isLoading && !event ? <HText style={styles.notes}>This event is over, or it is not in the calendar any more.</HText> : null}
        {event ? <EventDetails event={event} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function EventDetails({ event }: { event: ComingUpEvent }) {
  const hide = useHideEventTitle();
  const { link } = event;
  const notes = plainText(event.notes);
  return (
    <>
      <HText accessibilityRole="header" style={helpStyles.title}>{event.title}</HText>
      <View>
        <HText style={styles.fact}>{fullTime(event)}</HText>
        {event.location ? <HText selectable style={styles.fact}>{event.location}</HText> : null}
        <View style={styles.calendar}>
          <CalendarDots calendars={event.calendars} />
          <HText style={styles.fact}>{calendarNames(event.calendars)}</HText>
        </View>
        {event.clashesWith ? <HText style={[styles.fact, styles.clash]}>Same time as {event.clashesWith}</HText> : null}
      </View>
      {event.addedByHestia ? (
        <View style={styles.calendar}>
          <FlameMark size={16} />
          <HText style={styles.notes}>Added by Hestia</HText>
        </View>
      ) : null}
      {notes ? <HText selectable style={styles.notes}>{notes}</HText> : null}
      <Card label="Actions">
        {link ? <LinkRow label="Open in Google Calendar" onPress={() => void Linking.openURL(link)} /> : null}
        <LinkRow
          label={event.hidden ? 'Show events like this again' : 'Do not show events like this'}
          onPress={() => {
            if (!hide.isPending) hide.mutate({ title: event.title, hidden: !event.hidden });
          }}
        />
      </Card>
      {event.hidden ? <HText style={styles.notes}>Coming up does not show “{event.title}”. It stays in All events.</HText> : null}
      {hide.isError ? <HText style={styles.clash}>{messageOf(hide.error, 'That did not work. Try again.')}</HText> : null}
    </>
  );
}

/** Google Calendar can keep notes as simple HTML. */
function plainText(notes: string | null): string | null {
  return notes?.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim() || null;
}

const styles = StyleSheet.create({
  fact: { fontSize: 17, lineHeight: 26, color: hestia.colors.inkSoft },
  calendar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notes: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  clash: { color: hestia.colors.emberDeep },
});
