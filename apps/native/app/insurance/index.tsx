import { useRouter } from 'expo-router';
import { useHouse, useInsurancePolicies, useTodos, useVehicles, type InsurancePolicy, type PolicyKind, type Todo } from '@meals_client/core';
import { CarPicture } from '../../components/cars/CarPicture';
import { pounds } from '../../components/cars/carStatus';
import { EmptyArea } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { CostSummary } from '../../components/hestia/CostSummary';
import { Card, Mark, Row } from '../../components/hestia/Row';
import { HousePicture } from '../../components/house/HousePicture';
import { PolicyIcon } from '../../components/insurance/PolicyIcon';
import { grouped, policyState, renewalChangeText, yearlyCosts } from '../../components/insurance/policyStatus';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfPolicies } from '../../components/todos/todos';

/**
 * The Insurance area, in the order a member asks: what does it cost, does anything need me,
 * and is each thing I own covered. A policy opens its own screen, with the claims number.
 */
export default function InsuranceScreen() {
  const router = useRouter();
  const { data: policies, isLoading, isError, isRefetching, refetch } = useInsurancePolicies();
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
          {grouped(policies).map((group) => {
            if (group.key === 'home') return <HomeCard key={group.key} policies={group.policies} />;
            if (group.key === 'cars') return <CarCards key={group.key} policies={group.policies} />;
            return (
              <Card key={group.key} label={group.title}>
                {group.policies.map((policy) => <PolicyRow key={policy.id} policy={policy} />)}
              </Card>
            );
          })}
        </>
      ) : null}
    </AreaScreen>
  );
}

/** The yearly total, and a quiet bar of what each group costs. */
function Cost({ policies }: { policies: InsurancePolicy[] }) {
  const costs = yearlyCosts(policies);
  const total = costs.reduce((sum, cost) => sum + cost.pounds, 0);
  if (total === 0) return null;
  return (
    <CostSummary
      total={`${pounds(total)} a year`}
      detail={`about ${pounds(total / 12)} a month · ${policies.length} polic${policies.length === 1 ? 'y' : 'ies'}`}
      costs={costs}
    />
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

/** The home's policies, under its drawing. */
function HomeCard({ policies }: { policies: InsurancePolicy[] }) {
  const router = useRouter();
  const { data: house } = useHouse();
  return (
    <Card label="Home">
      {house ? (
        <Row mark={<HousePicture house={house} width={56} />} title={house.address ?? 'Our home'} onPress={() => router.push('/house')} />
      ) : null}
      {policies.map((policy) => <PolicyRow key={policy.id} policy={policy} />)}
    </Card>
  );
}

/** A card for each car, with its picture and the policies that cover it. Policies that name no car come last. */
function CarCards({ policies }: { policies: InsurancePolicy[] }) {
  const router = useRouter();
  const { data: vehicles } = useVehicles();
  const carIds = [...new Set(policies.map((policy) => policy.vehicleId))].sort((a, b) => Number(!a) - Number(!b));
  return carIds.map((carId) => {
    const car = vehicles?.find((vehicle) => vehicle.id === carId) ?? null;
    return (
      <Card key={carId ?? 'none'} label={car?.name ?? 'Cars'}>
        {car ? (
          <Row
            mark={<CarPicture vehicle={car} width={56} />}
            title={car.name}
            detail={car.registration}
            onPress={() => router.push({ pathname: '/cars/[id]', params: { id: car.id } })}
          />
        ) : null}
        {policies.filter((policy) => policy.vehicleId === carId).map((policy) => (
          <PolicyRow key={policy.id} policy={policy} title={car ? CAR_COVER[policy.kind] : undefined} />
        ))}
      </Card>
    );
  });
}

/** Under a car's picture, the kind of cover says more than the policy's long name. */
const CAR_COVER: Partial<Record<PolicyKind, string>> = { CAR: 'Car insurance', BREAKDOWN: 'Breakdown cover' };

/** One policy: the insurer's logo, what the policy is, and when it renews. Only a problem or a near renewal has colour. */
function PolicyRow({ policy, title = policy.name }: { policy: InsurancePolicy; title?: string }) {
  const router = useRouter();
  const state = policyState(policy);
  return (
    <Row
      mark={<Mark logo={policy.provider} icon={<PolicyIcon kind={policy.kind} />} />}
      title={title}
      detail={policy.provider}
      state={state.text}
      tone={state.tone}
      onPress={() => router.push({ pathname: '/insurance/[id]', params: { id: policy.id } })}
    />
  );
}
