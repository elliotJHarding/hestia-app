import { useRouter } from 'expo-router';
import { useInsurancePolicies, useVehicles, type InsurancePolicy } from '@meals_client/core';
import { DueRow, EmptyArea, FieldRow, ItemCard } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { policyKindLabel, premiumText } from '../../components/hestia/insurance';

/** The Insurance area: one card per policy, the next renewal first (the server sends them in that order). */
export default function InsuranceScreen() {
  const router = useRouter();
  const { data: policies, isLoading, isError, isRefetching, refetch } = useInsurancePolicies();
  const { data: vehicles } = useVehicles();
  const vehicleName = (id: string | null) => vehicles?.find((vehicle) => vehicle.id === id)?.name ?? null;

  return (
    <AreaScreen
      areaKey="insurance"
      title="Insurance"
      action={{ label: 'Add policy', onPress: () => router.push('/insurance/edit') }}
      loading={isLoading}
      error={isError ? { message: 'Could not load your policies.', retry: () => void refetch() } : undefined}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
      lastChange={newestChange((policies ?? []).map((policy) => policy.lastChange))}
      sourceNote="Hestia keeps these up to date from your emails and chats. Tap a policy to correct it."
    >
      {policies?.length === 0 ? (
        <EmptyArea areaKey="insurance" text="No policies yet. Add one, or ask Hestia to find them in your email." />
      ) : null}
      {policies?.map((policy) => (
        <PolicyCard key={policy.id} policy={policy} vehicleName={vehicleName(policy.vehicleId)} />
      ))}
    </AreaScreen>
  );
}

function PolicyCard({ policy, vehicleName }: { policy: InsurancePolicy; vehicleName: string | null }) {
  const router = useRouter();
  const premium = premiumText(policy.premium, policy.premiumFrequency);
  return (
    <ItemCard
      title={policy.name}
      subtitle={[policyKindLabel(policy.kind), policy.provider].filter(Boolean).join(' · ')}
      accessibilityHint="Edit this policy"
      onPress={() => router.push({ pathname: '/insurance/edit', params: { id: policy.id } })}
    >
      <DueRow label="Renewal" date={policy.renewalDate} />
      {premium ? <FieldRow label="Premium" value={premium} /> : null}
      {policy.policyNumber ? <FieldRow label="Policy number" value={policy.policyNumber} /> : null}
      {policy.coverSummary ? <FieldRow label="Cover" value={policy.coverSummary} /> : null}
      {vehicleName ? <FieldRow label="Car" value={vehicleName} onPress={() => router.push('/cars')} /> : null}
    </ItemCard>
  );
}
