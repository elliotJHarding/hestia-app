import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  useBills,
  useInsurancePolicies,
  useTodos,
  useVehicles,
  type Bill,
  type InsurancePolicy,
  type Todo,
  type Vehicle,
} from '@meals_client/core';
import {
  amountText,
  billState,
  carsMonthly,
  groupedBills,
  insuranceMonthly,
  methodText,
  money,
  monthlyCosts,
  paymentsThisMonth,
  perText,
  yearlyCost,
  type Payment,
} from '../../components/bills/bills';
import { pounds } from '../../components/cars/carStatus';
import { Section } from '../../components/cars/parts';
import { EmptyArea } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { shortDate } from '../../components/hestia/dates';
import { ChevronIcon } from '../../components/hestia/icons';
import { STATUS_INK, StatusMark } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { policyKindLabel } from '../../components/hestia/insurance';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfBills } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * The Bills area, as the Bills mockup: what goes out each month, what needs a member, this month's payments
 * by day, what changes, and every bill. Car costs and premiums stay in Cars and Insurance: Bills shows them
 * and opens them there.
 */
export default function BillsScreen() {
  const router = useRouter();
  const { data: bills, isLoading, isError, isRefetching, refetch } = useBills();
  const { data: vehicles } = useVehicles();
  const { data: policies } = useInsurancePolicies();
  const { data: todos, refetch: refetchTodos } = useTodos();
  const refresh = () => {
    void refetch();
    void refetchTodos();
  };
  const cars = (vehicles ?? []).filter((vehicle) => !vehicle.soldOn);
  const live = (policies ?? []).filter((policy) => policy.state.state !== 'ENDED');

  return (
    <AreaScreen
      areaKey="bills"
      title="Bills"
      action={{ label: 'Add bill', onPress: () => router.push('/bills/edit') }}
      loading={isLoading}
      error={isError && !bills ? { message: 'Could not load your bills.', retry: refresh } : undefined}
      onRefresh={refresh}
      refreshing={isRefetching}
      lastChange={newestChange((bills ?? []).map((bill) => bill.lastChange))}
      sourceNote="Hestia finds bills in your emails. It does not see your bank. A Direct Debit counts as paid unless an email says it failed."
    >
      {bills?.length === 0 ? (
        <EmptyArea areaKey="bills" text="No bills yet. Add one, or ask Hestia to find them in your email." />
      ) : null}
      {bills ? (
        <>
          <Cost bills={bills} vehicles={cars} policies={live} />
          <BillTodos bills={bills} todos={todosOfBills(todos)} />
          <ThisMonth payments={paymentsThisMonth(bills, cars, live)} />
          <ChangedLately bills={bills} />
          <AllBills bills={bills} vehicles={cars} policies={live} />
        </>
      ) : null}
    </AreaScreen>
  );
}

const COST_TONES = [hestia.colors.stone, hestia.colors.stoneLight, hestia.colors.field, hestia.colors.chip, hestia.colors.rule];

/** The monthly total with the cars and premiums, and a quiet bar of what each part costs. */
function Cost({ bills, vehicles, policies }: { bills: Bill[]; vehicles: Vehicle[]; policies: InsurancePolicy[] }) {
  const costs = monthlyCosts(bills, carsMonthly(vehicles), insuranceMonthly(policies));
  const total = costs.reduce((sum, cost) => sum + cost.pounds, 0);
  if (total === 0) return null;
  return (
    <View style={styles.cost}>
      <View style={styles.costHead}>
        <HText style={styles.costTotal}>{`${pounds(total)} a month`}</HText>
        <HText style={styles.costSub}>
          {`about ${pounds(total * 12)} a year · ${bills.length} bill${bills.length === 1 ? '' : 's'}`}
        </HText>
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

function BillTodos({ bills, todos }: { bills: Bill[]; todos: Todo[] }) {
  const router = useRouter();
  return (
    <NeedsYou
      todos={todos}
      aboutOf={(todo) => bills.find((bill) => bill.id === todo.billId)?.name ?? null}
      openOf={(todo) => () => router.push({ pathname: '/bills/[id]', params: { id: todo.billId! } })}
    />
  );
}

/**
 * This month's payments by day, with a line for today: what has gone out, and what is still to come.
 * A payment from Cars or Insurance carries the area's name. A failed payment is red.
 */
function ThisMonth({ payments }: { payments: Payment[] }) {
  const router = useRouter();
  if (payments.length === 0) return null;
  const today = new Date();
  const month = today.toLocaleDateString('en-GB', { month: 'long' });
  const shortMonth = today.toLocaleDateString('en-GB', { month: 'short' });
  const isPast = (payment: Payment) => payment.day !== null && payment.day <= today.getDate();
  const goneOut = payments.filter((payment) => isPast(payment) && !payment.failed).reduce((sum, payment) => sum + payment.amount, 0);
  const todayAt = payments.findIndex((payment) => !isPast(payment));
  const rows = payments.map((payment) => (
    <Pressable
      key={payment.key}
      accessibilityRole="link"
      onPress={() => router.push(payment.href)}
      style={({ pressed }) => [styles.day, pressed && styles.pressed]}
    >
      <HText style={styles.dayDate}>{payment.day ? `${payment.day} ${shortMonth}` : 'No day'}</HText>
      <View style={styles.dayName}>
        <HText style={[styles.dayTitle, !isPast(payment) && styles.toCome]} numberOfLines={1}>
          {payment.title}
          {payment.failed ? <HText style={styles.failed}> · failed</HText> : null}
        </HText>
        {payment.area ? <HText style={styles.tag}>{payment.area}</HText> : null}
      </View>
      <HText style={[styles.dayAmount, !isPast(payment) && styles.toComeAmount, payment.failed && styles.failed]}>
        {money(Math.round(payment.amount * 100) / 100)}
      </HText>
    </Pressable>
  ));
  const todayLine = (
    <View key="today" style={styles.today}>
      <HText style={styles.todayLabel}>Today</HText>
      <HText style={styles.todayText}>{`${money(goneOut)} gone out so far`}</HText>
    </View>
  );
  if (todayAt === -1) rows.push(todayLine);
  else rows.splice(todayAt, 0, todayLine);
  return <Section title={month}>{rows}</Section>;
}

/** The price changes that providers announced, which have not started yet. */
function ChangedLately({ bills }: { bills: Bill[] }) {
  const changes = bills.filter((bill) => bill.amount !== null && bill.newAmount !== null);
  if (changes.length === 0) return null;
  return (
    <Section title="Changed lately">
      {changes.map((bill) => {
        const when = [bill.newAmountFrom ? `From ${shortDate(bill.newAmountFrom)}.` : null, bill.newAmountBasis ? `${bill.newAmountBasis}.` : null];
        return (
          <View key={bill.id} style={styles.change}>
            <View style={styles.changeLine}>
              <HText style={styles.changeName} numberOfLines={1}>{bill.name}</HText>
              <HText style={styles.changeAmount}>{`${money(bill.amount!)} → ${money(bill.newAmount!)}${perText(bill.frequency)}`}</HText>
            </View>
            <HText style={styles.changeWhen}>{when.filter(Boolean).join(' ')}</HText>
          </View>
        );
      })}
    </Section>
  );
}

/** Every bill in groups, then a row each for the costs that live in Cars and Insurance. */
function AllBills({ bills, vehicles, policies }: { bills: Bill[]; vehicles: Vehicle[]; policies: InsurancePolicy[] }) {
  const cars = carsMonthly(vehicles);
  const insurance = insuranceMonthly(policies);
  const kinds = [...new Set(policies.map((policy) => policyKindLabel(policy.kind)))].join(', ');
  return (
    <Section title="All bills">
      {groupedBills(bills).map((group) => (
        <View key={group.title}>
          <HText style={styles.group}>{group.title}</HText>
          {group.bills.map((bill) => (
            <BillRow key={bill.id} bill={bill} />
          ))}
        </View>
      ))}
      {cars > 0 || insurance > 0 ? (
        <View>
          <HText style={styles.group}>From other areas</HText>
          {cars > 0 ? (
            <AreaRow
              title="Cars"
              detail={`Finance and road tax · ${vehicles.length} car${vehicles.length === 1 ? '' : 's'}`}
              monthly={cars}
              href="/cars"
            />
          ) : null}
          {insurance > 0 ? <AreaRow title="Insurance" detail={kinds} monthly={insurance} href="/insurance" /> : null}
        </View>
      ) : null}
    </Section>
  );
}

/** One bill: its name and provider, what it costs a month, and its state. Only a problem or a near date has colour. */
function BillRow({ bill }: { bill: Bill }) {
  const router = useRouter();
  const state = billState(bill);
  const yearly = yearlyCost(bill);
  const monthly = yearly !== null ? yearly / 12 : null;
  const notMonthly = bill.frequency !== 'MONTHLY' && bill.amount !== null ? amountText(bill.amount, bill.frequency) : null;
  const detail = [bill.provider, notMonthly, methodText(bill.paymentMethod)].filter(Boolean).join(' · ');
  const change = bill.newAmount !== null && bill.newAmountFrom ? `${money(bill.newAmount)} from ${shortDate(bill.newAmountFrom)}` : null;
  const stateText = state.tone === 'soon' || state.tone === 'problem' ? state.text : (change ?? state.text);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[bill.name, stateText].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/bills/[id]', params: { id: bill.id } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rowText}>
        <HText style={styles.rowTitle} numberOfLines={2}>{bill.name}</HText>
        {detail ? <HText style={styles.rowDetail} numberOfLines={1}>{detail}</HText> : null}
      </View>
      <View style={styles.rowEnd}>
        {monthly !== null ? <HText style={styles.rowAmount}>{money(Math.round(monthly * 100) / 100)}</HText> : null}
        {stateText ? (
          <View style={styles.rowState}>
            {state.tone === 'soon' || state.tone === 'problem' ? <StatusMark tone={state.tone} size={12} /> : null}
            <HText
              style={[styles.rowStateText, (state.tone === 'soon' || state.tone === 'problem') && { color: STATUS_INK[state.tone] }]}
              numberOfLines={1}
            >
              {stateText}
            </HText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function AreaRow({ title, detail, monthly, href }: { title: string; detail: string; monthly: number; href: Href }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${pounds(monthly)} a month, open ${title}`}
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rowText}>
        <HText style={styles.rowTitle}>{title}</HText>
        <HText style={styles.rowDetail} numberOfLines={1}>{detail}</HText>
      </View>
      <View style={styles.rowEnd}>
        <HText style={styles.rowAmount}>{pounds(monthly)}</HText>
        <View style={styles.rowState}>
          <HText style={styles.rowStateText}>{`Open ${title}`}</HText>
          <ChevronIcon size={12} color={hestia.colors.stoneLight} />
        </View>
      </View>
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
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  dayDate: { width: 52, fontSize: 13, color: hestia.colors.muted },
  dayName: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayTitle: { flexShrink: 1, fontSize: 14 },
  toCome: { color: hestia.colors.stone },
  dayAmount: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  toComeAmount: { fontFamily: hestia.fonts.medium, color: hestia.colors.stone },
  failed: { color: hestia.colors.problem },
  tag: {
    paddingHorizontal: 6,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: hestia.colors.chip,
    fontFamily: hestia.fonts.semiBold,
    fontSize: 11,
    color: hestia.colors.inkSoft,
  },
  today: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
    backgroundColor: hestia.colors.paper,
  },
  todayLabel: { width: 52, fontFamily: hestia.fonts.bold, fontSize: 13 },
  todayText: { flex: 1, fontSize: 12, color: hestia.colors.muted },
  change: { gap: 2, paddingVertical: 9, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  changeLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  changeName: { flexShrink: 1, fontSize: 14 },
  changeAmount: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  changeWhen: { fontSize: 12, color: hestia.colors.muted },
  group: {
    paddingTop: 10,
    paddingHorizontal: 14,
    paddingBottom: 4,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
    fontFamily: hestia.fonts.semiBold,
    fontSize: 12,
    color: hestia.colors.stone,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  rowText: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 14 },
  rowDetail: { fontSize: 12, color: hestia.colors.muted },
  rowEnd: { alignItems: 'flex-end', maxWidth: '50%' },
  rowAmount: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  rowState: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowStateText: { flexShrink: 1, fontSize: 12, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
