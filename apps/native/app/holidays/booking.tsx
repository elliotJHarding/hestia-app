import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { useSaveTrip, useTrips, type BookingKind, type BookingState, type Trip, type TripBooking } from '@meals_client/core';
import { DeleteButton } from '../../components/hestia/AreaCard';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { Choices, FormScreen, numberOrNull, numberText, textOrNull } from '../../components/hestia/Form';
import { BOOKING_KINDS, BOOKING_STATES, inputOf } from '../../components/holidays/trips';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Add a booking to a trip (?trip=), or edit one (&id=). */
export default function EditBookingScreen() {
  const { trip: tripId, id } = useLocalSearchParams<{ trip: string; id?: string }>();
  const { data: trips } = useTrips();
  const trip = trips?.find((candidate) => candidate.id === tripId);
  if (!trip) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  return <BookingForm key={id ?? 'new'} trip={trip} booking={trip.bookings.find((booking) => booking.id === id)} />;
}

const NAME_EXAMPLES: Record<BookingKind, string> = {
  TRAVEL: 'Flight to Nice',
  STAY: 'Two-bedroom lodge',
  CAR: 'Hire car',
  ACTIVITY: 'Archery',
};

const PAID = [{ value: 'yes', label: 'Paid' }, { value: 'no', label: 'Not paid yet' }] as const;

function BookingForm({ trip, booking }: { trip: Trip; booking: TripBooking | undefined }) {
  const router = useRouter();
  const save = useSaveTrip();

  const [kind, setKind] = useState<BookingKind>(booking?.kind ?? 'STAY');
  const [state, setState] = useState<BookingState>(booking?.state ?? 'BOOKED');
  const [name, setName] = useState(booking?.name ?? '');
  const [provider, setProvider] = useState(booking?.provider ?? '');
  const [reference, setReference] = useState(booking?.reference ?? '');
  const [detail, setDetail] = useState(booking?.detail ?? '');
  const [startsOn, setStartsOn] = useState(toFormDate(booking?.startsOn ?? null));
  const [endsOn, setEndsOn] = useState(toFormDate(booking?.endsOn ?? null));
  const [price, setPrice] = useState(numberText(booking?.price ?? null));
  const [paid, setPaid] = useState<'yes' | 'no' | null>(booking?.paid == null ? null : booking.paid ? 'yes' : 'no');
  const [error, setError] = useState<string | null>(null);

  const read = (): TripBooking | string => {
    if (!name.trim()) return `Give it a name, for example ${NAME_EXAMPLES[kind]}.`;
    const from = fromFormDate(startsOn);
    const to = fromFormDate(endsOn);
    if (from === undefined || to === undefined) return 'Type each date as day/month/year, for example 17/05/2027.';
    if (to && !from) return 'Add the first day too.';
    if (from && to && to < from) return 'The last day is before the first day.';
    const amount = numberOrNull(price);
    if (amount === undefined) return 'Type the price as an amount in pounds, for example 549.';
    return {
      ...booking,
      kind,
      state,
      name: name.trim(),
      provider: textOrNull(provider),
      reference: textOrNull(reference),
      detail: textOrNull(detail),
      startsOn: from,
      endsOn: to,
      price: amount,
      paid: paid === null ? null : paid === 'yes',
    };
  };

  const saveBookings = async (bookings: TripBooking[]) => {
    setError(null);
    try {
      await save.mutateAsync({ id: trip.id, input: { ...inputOf(trip), bookings } });
      router.back();
    } catch {
      setError('That was not saved. Try again.');
    }
  };

  const onSave = () => {
    const given = read();
    if (typeof given === 'string') setError(given);
    else void saveBookings(booking ? trip.bookings.map((other) => (other.id === booking.id ? given : other)) : [...trip.bookings, given]);
  };

  return (
    <FormScreen
      backLabel={trip.name}
      backHref={{ pathname: '/holidays/[id]', params: { id: trip.id } }}
      title={booking ? 'Edit booking' : 'Add a booking'}
      onSave={onSave}
      saving={save.isPending}
      error={error}
      footer={booking ? (
        <DeleteButton
          label="Delete this booking"
          onConfirm={() => void saveBookings(trip.bookings.filter((other) => other.id !== booking.id))}
          busy={save.isPending}
        />
      ) : null}
    >
      <Choices label="What is it" options={BOOKING_KINDS} value={kind} onChange={(value) => value && setKind(value)} />
      <Choices label="Is it booked" options={BOOKING_STATES} value={state} onChange={(value) => value && setState(value)} />
      <TextField label="Name" value={name} onChangeText={setName} placeholder={NAME_EXAMPLES[kind]} />
      <TextField label="Company" value={provider} onChangeText={setProvider} />
      <TextField label="Booking reference" value={reference} onChangeText={setReference} autoCapitalize="characters" />
      <TextField label="For the day" value={detail} onChangeText={setDetail} placeholder="Check in from 16:00" />
      <TextField label="First day (dd/mm/yyyy)" value={startsOn} onChangeText={setStartsOn} keyboardType="numbers-and-punctuation" />
      <TextField label="Last day (dd/mm/yyyy)" value={endsOn} onChangeText={setEndsOn} keyboardType="numbers-and-punctuation" />
      <TextField label="Price (£)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      <Choices label="Is it paid" options={PAID} value={paid} onChange={setPaid} optional />
    </FormScreen>
  );
}
