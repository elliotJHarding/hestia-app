import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useInsurancePolicies, useTodos, useVehicles, type InsurancePolicy, type Todo, type Vehicle } from '@meals_client/core';
import { CarPicture } from '../../components/cars/CarPicture';
import {
  carDateTone,
  carFacts,
  inDays,
  insuranceDate,
  isEstimated,
  motDate,
  nextDate,
  policiesOf,
  roadTaxDate,
  serviceDate,
  tileText,
  type CarDate,
} from '../../components/cars/carStatus';
import { EstimateRing } from '../../components/cars/icons';
import { Plate } from '../../components/cars/parts';
import { EmptyArea } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { shortDate } from '../../components/hestia/dates';
import { STATUS_INK, StatusMark } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { TodoIcon } from '../../components/todos/TodoIcon';
import { todosOfCar } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * The Cars area: one quiet card for each car. A card shows its picture, whether the car is legal to drive,
 * the next date, and what needs a member. Colour marks only an exception. A car opens its own screen.
 */
export default function CarsScreen() {
  const router = useRouter();
  const { data: vehicles, isLoading, isError, isRefetching, refetch } = useVehicles();
  const { data: policies, refetch: refetchPolicies } = useInsurancePolicies();
  const { data: todos, refetch: refetchTodos } = useTodos();

  const onRoad = (vehicles ?? []).filter((vehicle) => !vehicle.soldOn);
  const sold = (vehicles ?? []).filter((vehicle) => vehicle.soldOn);
  const anyEstimate = onRoad.some((vehicle) =>
    [roadTaxDate(vehicle), motDate(vehicle), insuranceDate(vehicle, policiesOf(vehicle, policies).insurance)].some(isEstimated),
  );
  const refresh = () => {
    void refetch();
    void refetchPolicies();
    void refetchTodos();
  };

  return (
    <AreaScreen
      areaKey="cars"
      title="Cars"
      action={{ label: 'Add car', onPress: () => router.push('/cars/edit') }}
      loading={isLoading}
      // The copy kept on the phone still shows when the cars do not load.
      error={isError && !vehicles ? { message: 'Could not load your cars.', retry: refresh } : undefined}
      onRefresh={refresh}
      refreshing={isRefetching}
      lastChange={newestChange((vehicles ?? []).map((vehicle) => vehicle.lastChange))}
      sourceNote="Hestia keeps these up to date from your emails and chats."
    >
      {vehicles?.length === 0 ? (
        <EmptyArea areaKey="cars" text="No cars yet. Add one, or tell Hestia about your cars." />
      ) : null}
      {onRoad.map((vehicle) => (
        <CarCard key={vehicle.id} vehicle={vehicle} policies={policies} todos={todosOfCar(todos, vehicle.id, policies)} />
      ))}
      {anyEstimate ? (
        <View style={styles.estimateNote}>
          <EstimateRing size={8} color={hestia.colors.muted} />
          <HText style={styles.note}>An estimate. Hestia worked it out from the yearly cycle.</HText>
        </View>
      ) : null}
      {sold.length > 0 ? <SoldCars vehicles={sold} /> : null}
    </AreaScreen>
  );
}

/** todos: the open todos about the car and its policies, from the household's one list. */
function CarCard({ vehicle, policies, todos }: { vehicle: Vehicle; policies: InsurancePolicy[] | undefined; todos: Todo[] }) {
  const router = useRouter();
  const { insurance } = policiesOf(vehicle, policies);
  const tax = roadTaxDate(vehicle);
  const mot = motDate(vehicle);
  const cover = insuranceDate(vehicle, insurance);
  const service = serviceDate(vehicle);
  const next = nextDate([service, tax, mot, cover]);
  // The tone of the next date alone: a failed payment shows as a todo line, not here.
  const nextTone = next?.status.date ? (next.status.days! < 0 ? 'problem' : next.status.state === 'DUE_SOON' ? 'soon' : 'ok') : 'unknown';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${vehicle.name}, open details`}
      onPress={() => router.push({ pathname: '/cars/[id]', params: { id: vehicle.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cardHead}>
        <CarPicture vehicle={vehicle} width={124} />
        <View style={styles.cardTitle}>
          <HText style={styles.name} numberOfLines={2}>{vehicle.name}</HText>
          <View style={styles.facts}>
            {vehicle.registration ? <Plate registration={vehicle.registration} /> : null}
            <HText style={styles.factsText}>{carFacts(vehicle).slice(0, 1).join(' · ')}</HText>
          </View>
        </View>
      </View>

      <View style={styles.statuses}>
        <Status label="Tax" carDate={tax} />
        <Status label="MOT" carDate={mot} />
        <Status label="Insurance" carDate={cover} />
        <Status label="Service" carDate={service} />
      </View>

      {todos.map((todo) => (
        <Line key={todo.id} icon={<TodoIcon kind={todo.kind} bare size={15} />}>
          <HText style={styles.lineText} numberOfLines={1}>{todo.title}</HText>
        </Line>
      ))}
      {next?.status.date ? (
        <Line icon={<StatusMark tone={nextTone === 'ok' ? 'unknown' : nextTone} size={12} />}>
          <HText style={styles.lineMuted} numberOfLines={1}>
            {`Next: ${next.label} ${shortDate(next.status.date)}`}
            {next === tax && vehicle.roadTaxDirectDebit === false ? ' · not Direct Debit' : ''}
          </HText>
          <HText style={[styles.lineDays, nextTone !== 'ok' && { color: STATUS_INK[nextTone] }]}>
            {inDays(next.status.date)}
          </HText>
        </Line>
      ) : null}
    </Pressable>
  );
}

/** Tax, MOT, insurance or service: a mark, a small label, and the month it runs to. Only a problem or a near date has colour. */
function Status({ label, carDate }: { label: string; carDate: CarDate }) {
  const tone = carDateTone(carDate);
  return (
    <View style={styles.status} accessibilityLabel={`${label}: ${tileText(carDate)}`}>
      <View style={styles.statusLabel}>
        <StatusMark tone={tone} size={13} />
        <HText style={styles.statusLabelText}>{label}</HText>
      </View>
      <View style={styles.statusValue}>
        <HText style={[styles.statusValueText, { color: STATUS_INK[tone] }]} numberOfLines={1}>
          {tileText(carDate)}
        </HText>
        {isEstimated(carDate) ? <EstimateRing size={7} color={hestia.colors.muted} /> : null}
      </View>
    </View>
  );
}

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <View style={styles.lineIcon}>{icon}</View>
      {children}
    </View>
  );
}

/** Sold cars leave the overview, but a member can still open them. */
function SoldCars({ vehicles }: { vehicles: Vehicle[] }) {
  const router = useRouter();
  return (
    <View style={styles.sold}>
      <HText style={styles.soldTitle}>Sold cars</HText>
      {vehicles.map((vehicle) => (
        <Pressable
          key={vehicle.id}
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/cars/[id]', params: { id: vehicle.id } })}
          style={({ pressed }) => [styles.soldRow, pressed && styles.pressed]}
        >
          <HText style={styles.soldName}>{vehicle.name}</HText>
          {vehicle.soldOn ? <HText style={styles.soldOn}>{`Sold ${shortDate(vehicle.soldOn)}`}</HText> : null}
        </Pressable>
      ))}
    </View>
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
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 12, paddingHorizontal: 14, paddingBottom: 4 },
  cardTitle: { flex: 1, minWidth: 0 },
  name: { fontFamily: hestia.fonts.semiBold, fontSize: 16, lineHeight: 21 },
  facts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  factsText: { fontSize: 12, color: hestia.colors.muted },
  statuses: { flexDirection: 'row', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 },
  status: { flex: 1, minWidth: 0, gap: 3 },
  statusLabel: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusLabelText: { fontSize: 12, color: hestia.colors.muted },
  statusValue: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 17 },
  statusValueText: { flexShrink: 1, fontFamily: hestia.fonts.medium, fontSize: 14 },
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
  lineMuted: { flex: 1, fontSize: 13, color: hestia.colors.muted },
  lineDays: { fontSize: 13, color: hestia.colors.muted },
  estimateNote: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: { fontSize: 12, color: hestia.colors.muted },
  sold: { gap: 4 },
  soldTitle: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.muted },
  soldRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  soldName: { fontSize: 14 },
  soldOn: { fontSize: 13, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
