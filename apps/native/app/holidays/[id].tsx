import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDrawTripPicture, useTodos, useTrips, type Trip, type TripBooking } from '@meals_client/core';
import { pounds } from '../../components/cars/carStatus';
import { BookingIcon } from '../../components/holidays/icons';
import { TripPicture } from '../../components/holidays/TripPicture';
import { countdown, nights, placeToShow, sourcesOf } from '../../components/holidays/trips';
import { dateRange, weekdayRange } from '../../components/hestia/dates';
import { BackIcon, FlameMark } from '../../components/hestia/icons';
import { problemOf } from '../../components/hestia/problems';
import { Card, FactRow, LinkRow, Mark, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfTrip } from '../../components/todos/todos';
import { contentColumn, hestia } from '../../theme/hestia';

/** One trip: the place, the days, what needs a member, what is booked, and where its facts came from. */
export default function TripScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: trips, isLoading } = useTrips();
  const trip = trips?.find((candidate) => candidate.id === id);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="link"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/holidays'))}
            style={styles.back}
          >
            <BackIcon />
            <HText style={styles.backLabel}>Holidays</HText>
          </Pressable>
          {trip ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/holidays/edit', params: { id: trip.id } })}
              style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
            >
              <HText style={styles.editLabel}>Edit</HText>
            </Pressable>
          ) : null}
        </View>
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
        {!isLoading && !trip ? <HText style={styles.note}>This trip is not in your household any more.</HText> : null}
        {trip ? <TripDetails trip={trip} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function TripDetails({ trip }: { trip: Trip }) {
  const router = useRouter();
  const { data: todos } = useTodos();
  const sources = sourcesOf(trip);
  return (
    <>
      <TripHero trip={trip} />
      <NeedsYou todos={todosOfTrip(todos, trip.id)} />
      <Bookings trip={trip} />
      <Facts trip={trip} />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: 'holidays' } })}
        style={({ pressed }) => [styles.ask, pressed && styles.pressed]}
      >
        <FlameMark size={16} filled={false} />
        <HText style={styles.askLabel}>Ask Hestia</HText>
      </Pressable>
      {trip.place ? <DrawAgain trip={trip} /> : null}
      {sources ? <HText style={styles.sources}>{sources}</HText> : null}
    </>
  );
}

function TripHero({ trip }: { trip: Trip }) {
  const place = placeToShow(trip);
  const length = [nights(trip), countdown(trip)].filter(Boolean).join(' · ');
  return (
    <View style={styles.hero}>
      <TripPicture trip={trip} width={trip.pictureMadeAt ? 300 : 120} />
      <HText accessibilityRole="header" style={styles.title}>{trip.name}</HText>
      {place ? <HText style={styles.days}>{place}</HText> : null}
      <HText style={styles.days}>{trip.startsOn ? weekdayRange(trip.startsOn, trip.endsOn) : 'No date yet'}</HText>
      {length ? <HText style={styles.length}>{length}</HText> : null}
    </View>
  );
}

function Bookings({ trip }: { trip: Trip }) {
  const router = useRouter();
  const open = (booking?: string) => router.push({ pathname: '/holidays/booking', params: { trip: trip.id, ...(booking ? { id: booking } : {}) } });
  return (
    <Card label="Bookings">
      {trip.bookings.map((booking) => (
        <Row
          key={booking.id}
          mark={<Mark logo={booking.provider} icon={<BookingIcon kind={booking.kind} />} />}
          title={booking.name}
          detail={bookingDetail(booking, trip)}
          value={booking.price === null ? null : pounds(booking.price)}
          state={bookingState(booking)}
          tone={booking.state === 'TO_BOOK' ? 'soon' : 'ok'}
          onPress={() => open(booking.id)}
          accessibilityHint="Edit this booking"
        />
      ))}
      <LinkRow label="Add a booking" onPress={() => open()} />
    </Card>
  );
}

/** "Forest Lodges · ref AB123", then what a member needs on the day. The days show when they are not the whole trip's. */
function bookingDetail({ provider, reference, detail, startsOn, endsOn }: TripBooking, trip: Trip): string | null {
  const wholeTrip = startsOn === trip.startsOn && endsOn === trip.endsOn;
  const days = startsOn && !wholeTrip ? dateRange(startsOn, endsOn) : null;
  const who = [provider, reference ? `ref ${reference}` : null].filter(Boolean).join(' · ');
  return [who, [days, detail].filter(Boolean).join(' · ')].filter(Boolean).join('\n') || null;
}

function bookingState({ state, paid }: TripBooking): string | null {
  if (state === 'TO_BOOK') return 'To book';
  if (state === 'NOT_NEEDED') return null;
  if (paid === null) return 'Booked';
  return paid ? 'Paid' : 'Not paid yet';
}

function Facts({ trip: { who, address, notes } }: { trip: Trip }) {
  if (!who && !address && !notes) return null;
  return (
    <Card label="About the trip">
      {who ? <FactRow label="Who's going">{who}</FactRow> : null}
      {address ? (
        <FactRow label="Address">
          <Pressable
            accessibilityRole="link"
            accessibilityHint="Opens the map"
            onPress={() => void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`)}
          >
            <HText style={styles.link}>{address}</HText>
          </Pressable>
        </FactRow>
      ) : null}
      {notes ? <FactRow label="Good to know">{notes}</FactRow> : null}
    </Card>
  );
}

/** Asks Hestia for a drawing of the place, then opens the chat in which it replies. */
function DrawAgain({ trip }: { trip: Trip }) {
  const router = useRouter();
  const draw = useDrawTripPicture();
  const [problem, setProblem] = useState<string | null>(null);

  const onDraw = async () => {
    setProblem(null);
    try {
      const { conversationId } = await draw.mutateAsync(trip.id);
      router.push({ pathname: '/chat/[id]', params: { id: conversationId } });
    } catch (e) {
      setProblem(problemOf(e, 'Hestia could not start the drawing. Try again.'));
    }
  };

  return (
    <View style={styles.draw}>
      <HText style={styles.drawText}>
        {problem ?? (trip.pictureMadeAt ? `Hestia drew this picture of ${trip.place}.` : `Hestia can draw ${trip.place}.`)}
      </HText>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: draw.isPending, disabled: draw.isPending }}
        disabled={draw.isPending}
        onPress={onDraw}
        style={({ pressed }) => [styles.drawButton, (pressed || draw.isPending) && styles.pressed]}
      >
        <HText style={styles.drawLabel}>{trip.pictureMadeAt ? 'Draw again' : 'Draw it'}</HText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { ...contentColumn, paddingHorizontal: hestia.gutter, paddingTop: 14, paddingBottom: 24, gap: 14 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  editButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.surface,
  },
  editLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  hero: { alignItems: 'center', gap: 2 },
  title: { marginTop: 8, fontFamily: hestia.fonts.bold, fontSize: 26, lineHeight: 32, textAlign: 'center' },
  days: { fontSize: 15, lineHeight: 21, color: hestia.colors.inkSoft, textAlign: 'center' },
  length: { fontSize: 13, lineHeight: 18, color: hestia.colors.muted },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.surface,
  },
  askLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 15 },
  link: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberDeep },
  note: { fontSize: 13, color: hestia.colors.muted },
  sources: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  draw: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  drawText: { flex: 1, fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  drawButton: {
    minHeight: 32,
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.surface,
  },
  drawLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 12 },
  pressed: { opacity: 0.7 },
});
