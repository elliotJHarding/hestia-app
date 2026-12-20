import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useInsurancePolicies, useTodos, useVehicles, type InsurancePolicy, type Todo, type Vehicle } from '@meals_client/core';
import { CarPicture } from '../../components/cars/CarPicture';
import { pounds } from '../../components/cars/carStatus';
import { Section } from '../../components/cars/parts';
import { EmptyArea } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { AreaIcon, CarsIcon, ChevronIcon } from '../../components/hestia/icons';
import { STATUS_INK, StatusMark } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { policyKindLabel } from '../../components/hestia/insurance';
import { grouped, policyState, renewalChangeText, yearlyCosts } from '../../components/insurance/policyStatus';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfPolicies } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * The Insurance area, in the order a member asks: what does it cost, does anything need me,
 * and is each thing I own covered. A policy opens its own screen, with the claims number.
 */
export default function InsuranceScreen() {
  const router = useRouter();
  const { data: policies, isLoading, isError, isRefetching, refetch } = useInsurancePolicies();
  const { data: vehicles } = useVehicles();
  const { data: todos, refetch: refetchTodos } = useTodos();
  const refresh = () => {
    void refetch();
    void refetchTodos();
  };

  return (
    <AreaScreen
      areaKey="insurance"
      title="Insurance"
      action={{ label: 'Add policy', onPress: () => router.push('/insurance/edit') }}
      loading={isLoading}
      error={isError && !policies ? { message: 'Could not load your policies.', retry: refresh } : undefined}
      onRefresh={refresh}
      refreshing={isRefetching}
      lastChange={newestChange((policies ?? []).map((policy) => policy.lastChange))}
      sourceNote="Hestia keeps these up to date from your emails and chats."
    >
      {policies?.length === 0 ? (
        <EmptyArea areaKey="insurance" text="No policies yet. Add one, or ask Hestia to find them in your email." />
      ) : null}
      {policies && policies.length > 0 ? (
        <>
          <Cost policies={policies} />
          <PolicyTodos policies={policies} todos={todosOfPolicies(todos)} />
          {grouped(policies).map((group) => (
            <Section key={group.key} title={group.title}>
              {group.key === 'cars'
                ? <CarGroups policies={group.policies} vehicles={vehicles} />
                : group.policies.map((policy) => <PolicyRow key={policy.id} policy={policy} icon={group.icon} />)}
            </Section>
          ))}
        </>
      ) : null}
    </AreaScreen>
  );
}

const COST_TONES = [hestia.colors.stone, hestia.colors.stoneLight, hestia.colors.field, hestia.colors.chip, hestia.colors.rule];

/** The yearly total, and a quiet bar of what each group costs. */
function Cost({ policies }: { policies: InsurancePolicy[] }) {
  const costs = yearlyCosts(policies);
  const total = costs.reduce((sum, cost) => sum + cost.pounds, 0);
  if (total === 0) return null;
  return (
    <View style={styles.cost}>
      <View style={styles.costHead}>
        <HText style={styles.costTotal}>{`${pounds(total)} a year`}</HText>
        <HText style={styles.costSub}>{`about ${pounds(total / 12)} a month · ${policies.length} policies`}</HText>
      </View>
      <View style={styles.costBar}>
        {costs.map((cost, index) => (
          <View key={cost.title} style={{ flex: cost.pounds, backgroundColor: COST_TONES[index] }} />
        ))}
      </View>
      <View style={styles.costKeys}>
        {costs.map((cost, index) => (
          <View key={cost.title} style={styles.costKey}>
            <View style={[styles.costSwatch, { backgroundColor: COST_TONES[index] }]} />
            <HText style={styles.costLabel}>{`${cost.title} ${pounds(cost.pounds)}`}</HText>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * "Needs you": the open todos about policies, from the household's one list. A renewal todo says the new price
 * when the insurer sent it.
 */
function PolicyTodos({ policies, todos }: { policies: InsurancePolicy[]; todos: Todo[] }) {
  const router = useRouter();
  const policyOf = (todo: Todo) => policies.find((policy) => policy.id === todo.policyId);
  return (
    <NeedsYou
      todos={todos}
      aboutOf={(todo) => {
        const policy = policyOf(todo);
        if (!policy) return null;
        return [policy.name, todo.kind === 'RENEWAL' ? renewalChangeText(policy) : null].filter(Boolean).join(' · ');
      }}
      openOf={(todo) => () => router.push({ pathname: '/insurance/[id]', params: { id: todo.policyId! } })}
    />
  );
}

/** Car policies under the car they cover, with its picture. Policies that name no car come last. */
function CarGroups({ policies, vehicles }: { policies: InsurancePolicy[]; vehicles: Vehicle[] | undefined }) {
  const router = useRouter();
  const carIds = [...new Set(policies.map((policy) => policy.vehicleId))];
  return (
    <>
      {carIds.map((carId) => {
        const car = vehicles?.find((vehicle) => vehicle.id === carId) ?? null;
        const forCar = policies.filter((policy) => policy.vehicleId === carId);
        return (
          <View key={carId ?? 'none'}>
            {car ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/cars/[id]', params: { id: car.id } })}
                style={({ pressed }) => [styles.carHead, pressed && styles.pressed]}
              >
                <CarPicture vehicle={car} width={56} />
                <HText style={styles.carName} numberOfLines={1}>{car.name}</HText>
              </Pressable>
            ) : null}
            {forCar.map((policy) => (
              <PolicyRow key={policy.id} policy={policy} icon="car" kindOnly={Boolean(car)} />
            ))}
          </View>
        );
      })}
    </>
  );
}

/** One policy: an icon, its name and insurer, and its state. Only a problem or a near renewal has colour. */
function PolicyRow({ policy, icon, kindOnly }: { policy: InsurancePolicy; icon: string; kindOnly?: boolean }) {
  const router = useRouter();
  const state = policyState(policy);
  // Under a car, the kind ("Car", "Breakdown") names the policy better than its long name.
  const title = kindOnly ? policyKindLabel(policy.kind) : policy.name;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${policy.name}, ${state.text}`}
      onPress={() => router.push({ pathname: '/insurance/[id]', params: { id: policy.id } })}
      style={({ pressed }) => [styles.policy, pressed && styles.pressed]}
    >
      <View style={styles.policyIcon}>
        {icon === 'car' ? <CarsIcon size={18} color={hestia.colors.stone} /> : <AreaIcon name={icon} size={18} color={hestia.colors.stone} />}
      </View>
      <View style={styles.policyText}>
        <HText style={styles.policyName} numberOfLines={1}>{title}</HText>
        {policy.provider ? <HText style={styles.policyProvider} numberOfLines={1}>{policy.provider}</HText> : null}
      </View>
      <View style={styles.policyState}>
        <StatusMark tone={state.tone} size={12} />
        <HText style={[styles.policyStateText, { color: state.tone === 'ok' ? hestia.colors.muted : STATUS_INK[state.tone] }]}>
          {state.text}
        </HText>
      </View>
      <ChevronIcon size={14} color={hestia.colors.stoneLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cost: { gap: 8, paddingHorizontal: 2 },
  costHead: { gap: 2 },
  costTotal: { fontFamily: hestia.fonts.semiBold, fontSize: 22 },
  costSub: { fontSize: 13, color: hestia.colors.muted },
  costBar: { flexDirection: 'row', height: 8, gap: 2, borderRadius: 4, overflow: 'hidden' },
  costKeys: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
  costKey: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  costSwatch: { width: 8, height: 8, borderRadius: 2 },
  costLabel: { fontSize: 12, color: hestia.colors.muted },
  carHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  carName: { flex: 1, fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  policy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  policyIcon: { width: 20, alignItems: 'center' },
  policyText: { flex: 1, minWidth: 0 },
  policyName: { fontSize: 14 },
  policyProvider: { fontSize: 12, color: hestia.colors.muted },
  policyState: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '45%' },
  policyStateText: { flexShrink: 1, fontSize: 12 },
  pressed: { opacity: 0.7 },
});
