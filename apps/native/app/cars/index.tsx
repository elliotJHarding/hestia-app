import { useRouter } from 'expo-router';
import { useVehicles, type Vehicle } from '@meals_client/core';
import { DueRow, EmptyArea, FieldRow, ItemCard } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { dueDate } from '../../components/hestia/dates';

const KM = new Intl.NumberFormat('en-GB');

/** The Cars area: one card per vehicle with its MOT, service, road tax and insurance, as in the Cars mockup. */
export default function CarsScreen() {
  const router = useRouter();
  const { data: vehicles, isLoading, isError, isRefetching, refetch } = useVehicles();

  return (
    <AreaScreen
      areaKey="cars"
      title="Cars"
      action={{ label: 'Add car', onPress: () => router.push('/cars/edit') }}
      loading={isLoading}
      error={isError ? { message: 'Could not load your cars.', retry: () => void refetch() } : undefined}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
      lastChange={newestChange((vehicles ?? []).map((vehicle) => vehicle.lastChange))}
      sourceNote="Hestia keeps these up to date from your emails and chats. Tap a car to correct it."
    >
      {vehicles?.length === 0 ? (
        <EmptyArea areaKey="cars" text="No cars yet. Add one, or tell Hestia about your cars." />
      ) : null}
      {vehicles?.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}
    </AreaScreen>
  );
}

function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();
  const subtitle = [vehicle.registration, vehicle.mileageKm !== null ? `${KM.format(vehicle.mileageKm)} km` : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <ItemCard
      title={vehicle.name}
      subtitle={subtitle || null}
      aside={vehicle.mainDriver}
      accessibilityHint="Edit this car"
      onPress={() => router.push({ pathname: '/cars/edit', params: { id: vehicle.id } })}
    >
      <DueRow label="MOT" date={vehicle.motDue} />
      <DueRow
        label="Service"
        date={vehicle.serviceDue}
        extra={vehicle.serviceDueKm !== null ? `${KM.format(vehicle.serviceDueKm)} km` : null}
      />
      <DueRow label="Road tax" date={vehicle.roadTaxDue} />
      {vehicle.insurancePolicyId ? (
        <FieldRow
          label="Insurance"
          value={vehicle.insuranceRenewal ? `Renews ${dueDate(vehicle.insuranceRenewal).text}` : 'View policy'}
          onPress={() => router.push('/insurance')}
        />
      ) : null}
    </ItemCard>
  );
}
