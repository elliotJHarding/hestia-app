import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import {
  useDeleteVehicle,
  useFamilyGroup,
  useSaveVehicle,
  useVehicles,
  type Vehicle,
  type VehicleInput,
} from '@meals_client/core';
import { DeleteButton } from '../../components/hestia/AreaCard';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { Choices, FormScreen, numberOrNull, numberText, textOrNull } from '../../components/hestia/Form';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Add a car, or edit one (?id=). */
export default function EditCarScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: vehicles, isLoading } = useVehicles();
  const vehicle = id ? vehicles?.find((candidate) => candidate.id === id) : undefined;

  if (id && isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  // Keyed by id, so the form starts again from the stored car when the route changes car.
  return <CarForm key={id ?? 'new'} vehicle={vehicle} />;
}

/** The fields that this form does not edit, sent back as stored so that a save keeps them. */
function keptFrom(vehicle: Vehicle | undefined): Partial<VehicleInput> {
  if (!vehicle) return {};
  const { id: _id, statuses: _statuses, pictureMadeAt: _picture, lastChange: _change, ...stored } = vehicle;
  return stored;
}

function CarForm({ vehicle }: { vehicle: Vehicle | undefined }) {
  const router = useRouter();
  const save = useSaveVehicle();
  const remove = useDeleteVehicle();
  const { data: household } = useFamilyGroup();

  const [name, setName] = useState(vehicle?.name ?? '');
  const [registration, setRegistration] = useState(vehicle?.registration ?? '');
  const [mainDriver, setMainDriver] = useState<string | null>(vehicle?.mainDriver ?? null);
  const [mileage, setMileage] = useState(numberText(vehicle?.mileageKm ?? null));
  const [motDue, setMotDue] = useState(toFormDate(vehicle?.motDue ?? null));
  const [serviceDue, setServiceDue] = useState(toFormDate(vehicle?.serviceDue ?? null));
  const [serviceKm, setServiceKm] = useState(numberText(vehicle?.serviceDueKm ?? null));
  const [roadTaxDue, setRoadTaxDue] = useState(toFormDate(vehicle?.roadTaxDue ?? null));
  const [notes, setNotes] = useState(vehicle?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const drivers = [...new Set([...(household?.users ?? []).map((member) => member.name), vehicle?.mainDriver])]
    .filter((driver): driver is string => Boolean(driver))
    .map((driver) => ({ value: driver, label: driver }));

  const read = (): VehicleInput | string => {
    if (!name.trim()) return 'Give the car a name, for example VW Golf.';
    const dates = { motDue: fromFormDate(motDue), serviceDue: fromFormDate(serviceDue), roadTaxDue: fromFormDate(roadTaxDue) };
    if (Object.values(dates).includes(undefined)) return 'Type each date as day/month/year, for example 09/01/2027.';
    const mileageKm = numberOrNull(mileage);
    const serviceDueKm = numberOrNull(serviceKm);
    if (mileageKm === undefined || serviceDueKm === undefined) return 'Type distances as whole kilometres.';
    return {
      ...keptFrom(vehicle),
      name: name.trim(),
      registration: textOrNull(registration)?.toUpperCase() ?? null,
      mainDriver,
      mileageKm,
      motDue: dates.motDue ?? null,
      serviceDue: dates.serviceDue ?? null,
      serviceDueKm,
      roadTaxDue: dates.roadTaxDue ?? null,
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
      await save.mutateAsync({ id: vehicle?.id, input });
      router.back();
    } catch {
      setError('The car was not saved. Try again.');
    }
  };

  const onDelete = async () => {
    if (!vehicle) return;
    try {
      await remove.mutateAsync(vehicle.id);
      router.back();
    } catch {
      setError('The car was not deleted. Try again.');
    }
  };

  return (
    <FormScreen
      backLabel="Cars"
      backHref="/cars"
      title={vehicle ? `Edit ${vehicle.name}` : 'Add car'}
      onSave={onSave}
      saving={save.isPending}
      error={error}
      footer={vehicle ? <DeleteButton label="Delete this car" onConfirm={onDelete} busy={remove.isPending} /> : null}
    >
      <TextField label="Name" value={name} onChangeText={setName} placeholder="VW Golf" />
      <TextField label="Registration" value={registration} onChangeText={setRegistration} autoCapitalize="characters" />
      {drivers.length > 0 ? (
        <Choices label="Main driver" options={drivers} value={mainDriver} onChange={setMainDriver} optional />
      ) : null}
      <TextField label="Mileage (km)" value={mileage} onChangeText={setMileage} keyboardType="number-pad" />
      <TextField label="MOT due (dd/mm/yyyy)" value={motDue} onChangeText={setMotDue} keyboardType="numbers-and-punctuation" />
      <TextField label="Service due (dd/mm/yyyy)" value={serviceDue} onChangeText={setServiceDue} keyboardType="numbers-and-punctuation" />
      <TextField label="Service due at (km)" value={serviceKm} onChangeText={setServiceKm} keyboardType="number-pad" />
      <TextField label="Road tax due (dd/mm/yyyy)" value={roadTaxDue} onChangeText={setRoadTaxDue} keyboardType="numbers-and-punctuation" />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
    </FormScreen>
  );
}
