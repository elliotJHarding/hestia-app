import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { useDeleteTrip, useSaveTrip, useTrips, type Trip, type TripInput } from '@meals_client/core';
import { DeleteButton } from '../../components/hestia/AreaCard';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { FormScreen, textOrNull } from '../../components/hestia/Form';
import { inputOf } from '../../components/holidays/trips';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Add a trip, or edit one (?id=). Its bookings have their own form. */
export default function EditTripScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: trips, isLoading } = useTrips();
  if (id && isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  return <TripForm key={id ?? 'new'} trip={trips?.find((trip) => trip.id === id)} />;
}

function TripForm({ trip }: { trip: Trip | undefined }) {
  const router = useRouter();
  const save = useSaveTrip();
  const remove = useDeleteTrip();

  const [name, setName] = useState(trip?.name ?? '');
  const [place, setPlace] = useState(trip?.place ?? '');
  const [startsOn, setStartsOn] = useState(toFormDate(trip?.startsOn ?? null));
  const [endsOn, setEndsOn] = useState(toFormDate(trip?.endsOn ?? null));
  const [who, setWho] = useState(trip?.who ?? '');
  const [address, setAddress] = useState(trip?.address ?? '');
  const [notes, setNotes] = useState(trip?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const read = (): TripInput | string => {
    const title = name.trim() || place.trim();
    if (!title) return 'Give it a name or a place, for example Lake District.';
    const from = fromFormDate(startsOn);
    const to = fromFormDate(endsOn);
    if (from === undefined || to === undefined) return 'Type each date as day/month/year, for example 17/05/2027.';
    if (to && !from) return 'Add the day you leave too.';
    if (from && to && to < from) return 'The day you come back is before the day you leave.';
    return {
      ...(trip ? inputOf(trip) : { bookings: [] }),
      name: title,
      place: textOrNull(place),
      startsOn: from,
      endsOn: to,
      who: textOrNull(who),
      address: textOrNull(address),
      notes: textOrNull(notes),
    };
  };

  const onSave = async () => {
    const input = read();
    if (typeof input === 'string') {
      setError(input);
      return;
    }
    setError(null);
    try {
      await save.mutateAsync({ id: trip?.id, input });
      router.back();
    } catch {
      setError('That was not saved. Try again.');
    }
  };

  const onDelete = async () => {
    try {
      await remove.mutateAsync(trip!.id);
      router.dismissTo('/holidays');
    } catch {
      setError('That was not deleted. Try again.');
    }
  };

  return (
    <FormScreen
      backLabel={trip ? trip.name : 'Holidays'}
      backHref="/holidays"
      title={trip ? 'Edit trip' : 'Add a trip'}
      onSave={onSave}
      saving={save.isPending}
      error={error}
      footer={trip ? <DeleteButton label="Delete this trip" onConfirm={onDelete} busy={remove.isPending} /> : null}
    >
      <TextField label="Name" value={name} onChangeText={setName} placeholder="Half-term in the Lakes" />
      <TextField label="Where" value={place} onChangeText={setPlace} placeholder="Keswick" />
      <TextField label="Leave on (dd/mm/yyyy)" value={startsOn} onChangeText={setStartsOn} keyboardType="numbers-and-punctuation" />
      <TextField label="Come back on (dd/mm/yyyy)" value={endsOn} onChangeText={setEndsOn} keyboardType="numbers-and-punctuation" />
      <TextField label="Who's going" value={who} onChangeText={setWho} />
      <TextField label="Address" value={address} onChangeText={setAddress} />
      <TextField label="Good to know" value={notes} onChangeText={setNotes} multiline />
    </FormScreen>
  );
}
