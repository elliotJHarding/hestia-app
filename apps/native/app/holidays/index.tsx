import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTodos, useTrips, type BookingStatus, type Todo, type Trip } from '@meals_client/core';
import { TripPicture } from '../../components/holidays/TripPicture';
import { countdown, isPast, nights, placeToShow, statusText } from '../../components/holidays/trips';
import { EmptyArea } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { dateRange } from '../../components/hestia/dates';
import { Card, LinkRow, Row } from '../../components/hestia/Row';
import { STATUS_INK, StatusMark, type StatusTone } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { TodoIcon } from '../../components/todos/TodoIcon';
import { todosOfTrip } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * The Holidays area: one quiet card for each trip, the next one first, as Cars has one for each car. A card shows the
 * place, the days, what is sorted and what needs a member. A trip opens its own screen.
 */
export default function HolidaysScreen() {
  const router = useRouter();
  const { data: trips, isLoading, isError, isRefetching, refetch } = useTrips();
  const { data: todos, refetch: refetchTodos } = useTodos();

  const toCome = (trips ?? []).filter((trip) => !isPast(trip));
  const past = (trips ?? []).filter(isPast).reverse();
  const refresh = () => {
    void refetch();
    void refetchTodos();
  };

  return (
    <AreaScreen
      areaKey="holidays"
      title="Holidays"
      action={{ label: 'Add trip', onPress: () => router.push('/holidays/edit') }}
      loading={isLoading}
      // The copy kept on the phone still shows when the trips do not load.
      error={isError && !trips ? { message: 'Could not load your trips.', retry: refresh } : undefined}
      onRefresh={refresh}
      refreshing={isRefetching}
      lastChange={newestChange((trips ?? []).map((trip) => trip.lastChange))}
      sourceNote="Hestia keeps these up to date from your emails and calendars."
    >
      {toCome.length === 0 ? (
        <EmptyArea areaKey="holidays" text="No trips coming up. Add one, or tell Hestia where you're going." />
      ) : null}
      {toCome.map((trip, index) => (
        <TripCard key={trip.id} trip={trip} isNext={index === 0} todos={todosOfTrip(todos, trip.id)} />
      ))}
      {past.length > 0 ? <PastTrips trips={past} /> : null}
    </AreaScreen>
  );
}

function TripCard({ trip, isNext, todos }: { trip: Trip; isNext: boolean; todos: Todo[] }) {
  const router = useRouter();
  const length = [nights(trip), isNext ? countdown(trip) : null].filter(Boolean).join(' · ');
  const place = placeToShow(trip);
  const { travel, stay, car, activities } = trip.statuses;
  // Four times "Unknown" tells a member nothing.
  const anythingKnown = [travel, stay, car, activities].some((status) => status.state !== null);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${trip.name}, open details`}
      onPress={() => router.push({ pathname: '/holidays/[id]', params: { id: trip.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cardHead}>
        <TripPicture trip={trip} width={124} />
        <View style={styles.cardTitle}>
          <HText style={styles.name} numberOfLines={2}>{trip.name}</HText>
          <HText style={styles.days}>{trip.startsOn ? dateRange(trip.startsOn, trip.endsOn) : 'No date yet'}</HText>
          {length ? <HText style={styles.facts}>{length}</HText> : null}
          {place ? <HText style={styles.facts} numberOfLines={1}>{place}</HText> : null}
          {trip.place ? null : <HText style={[styles.facts, styles.missing]}>Where is it?</HText>}
        </View>
      </View>

      {anythingKnown ? (
        <View style={styles.statuses}>
          <Status label="Travel" status={travel} />
          <Status label="Stay" status={stay} />
          <Status label="Car" status={car} />
          <Status label="Activities" status={activities} />
        </View>
      ) : null}

      {todos.map((todo) => (
        <View key={todo.id} style={styles.line}>
          <View style={styles.lineIcon}><TodoIcon kind={todo.kind} bare size={15} /></View>
          <HText style={styles.lineText} numberOfLines={1}>{todo.title}</HText>
        </View>
      ))}
    </Pressable>
  );
}

const TONES: Record<BookingStatus['tone'], StatusTone> = { OK: 'ok', SOON: 'soon', PROBLEM: 'problem', UNKNOWN: 'unknown' };

/** One part of the trip: a mark, a small label and a word. Only what is still to book has colour. */
function Status({ label, status }: { label: string; status: BookingStatus }) {
  const tone = TONES[status.tone];
  return (
    <View style={styles.status} accessibilityLabel={`${label}: ${statusText(status)}`}>
      <View style={styles.statusLabel}>
        <StatusMark tone={tone} size={13} />
        <HText style={styles.statusLabelText} numberOfLines={1}>{label}</HText>
      </View>
      <HText style={[styles.statusValue, { color: STATUS_INK[tone] }]} numberOfLines={1}>{statusText(status)}</HText>
    </View>
  );
}

/** Past trips stay out of the way until a member wants one. The latest comes first. */
function PastTrips({ trips }: { trips: Trip[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Card label="Past trips">
        <LinkRow label="Past trips" onPress={() => setOpen(true)} />
      </Card>
    );
  }
  return (
    <Card label="Past trips">
      {trips.map((trip) => (
        <Row
          key={trip.id}
          mark={<TripPicture trip={trip} width={56} />}
          title={trip.name}
          detail={placeToShow(trip)}
          state={dateRange(trip.startsOn!, trip.endsOn)}
          onPress={() => router.push({ pathname: '/holidays/[id]', params: { id: trip.id } })}
        />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
    overflow: 'hidden',
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 12, paddingHorizontal: 14, paddingBottom: 12 },
  cardTitle: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 21 },
  days: { fontSize: 14, lineHeight: 19 },
  facts: { fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  missing: { color: hestia.colors.emberDeep },
  statuses: { flexDirection: 'row', paddingHorizontal: 14, paddingBottom: 12 },
  status: { flex: 1, minWidth: 0, gap: 3 },
  statusLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusLabelText: { flexShrink: 1, fontSize: 12, color: hestia.colors.muted },
  statusValue: { paddingLeft: 17, fontFamily: hestia.fonts.medium, fontSize: 14 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  lineIcon: { width: 17, alignItems: 'center' },
  lineText: { flex: 1, fontSize: 13, color: hestia.colors.ink },
  pressed: { opacity: 0.7 },
});
