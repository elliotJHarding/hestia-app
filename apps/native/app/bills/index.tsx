import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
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
  insuranceMonthly,
  money,
  monthlyCosts,
  paymentText,
  paymentsThisMonth,
  type Payment,
} from '../../components/bills/bills';
import { pounds } from '../../components/cars/carStatus';
import { BillIcon } from '../../components/bills/BillIcon';
import { CoverIcon } from '../../components/cars/icons';
import { EmptyArea } from '../../components/hestia/AreaCard';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { shortDate } from '../../components/hestia/dates';
import { CostSummary } from '../../components/hestia/CostSummary';
import { CarsIcon } from '../../components/hestia/icons';
import { Card, Mark, Row } from '../../components/hestia/Row';
import type { StatusTone } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfBills } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * The Bills area: what goes out each month, what needs a member, this month's payments by day, and the bills
 * with no payment this month. Each bill shows once. Car costs and premiums stay in Cars and Insurance: Bills shows them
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
  const payments = paymentsThisMonth(bills ?? [], cars, live);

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
          <ThisMonth payments={payments} />
          <OtherBills bills={bills.filter((bill) => !payments.some((payment) => payment.bill?.id === bill.id))} />
        </>
      ) : null}
    </AreaScreen>
  );
}

/** The monthly total with the cars and premiums, and a quiet bar of what each part costs. */
function Cost({ bills, vehicles, policies }: { bills: Bill[]; vehicles: Vehicle[]; policies: InsurancePolicy[] }) {
  const costs = monthlyCosts(bills, carsMonthly(vehicles), insuranceMonthly(policies));
  const total = costs.reduce((sum, cost) => sum + cost.pounds, 0);
  if (total === 0) return null;
  return (
    <CostSummary
      total={`${pounds(total)} a month`}
      detail={`about ${pounds(total * 12)} a year · ${bills.length} bill${bills.length === 1 ? '' : 's'}`}
      costs={costs}
    />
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
 * This month's payments by day, with a line for today: what is above it has gone out. Each payment shows once,
 * with everything that is true of it now: a failed payment, a price change, or a contract that ends soon.
 */
function ThisMonth({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) return null;
  const today = new Date();
  const month = today.toLocaleDateString('en-GB', { month: 'short' });
  const isPast = (payment: Payment) => payment.day !== null && payment.day <= today.getDate();
  const past = payments.filter(isPast);
  const toCome = payments.filter((payment) => !isPast(payment));
  const goneOut = past.filter((payment) => !payment.failed).reduce((sum, payment) => sum + payment.amount, 0);
  const row = (payment: Payment) => <PaymentRow key={payment.key} payment={payment} month={month} />;
  return (
    <Card label="This month's payments">
      {past.map(row)}
      <View style={styles.today}>
        <HText style={styles.todayLabel}>{`Today, ${today.getDate()} ${month}`}</HText>
        <HText style={styles.todayText}>{`${money(pence(goneOut))} gone out this month`}</HText>
      </View>
      {toCome.map(row)}
    </Card>
  );
}

const pence = (amount: number) => Math.round(amount * 100) / 100;

function PaymentRow({ payment, month }: { payment: Payment; month: string }) {
  const router = useRouter();
  const { bill, provider, area } = payment;
  const icon = bill ? <BillIcon kind={bill.kind} /> : area === 'Cars' ? <CarsIcon size={20} color={hestia.colors.stone} /> : <CoverIcon size={20} color={hestia.colors.stone} />;
  const news = payment.failed ? { text: 'Payment failed', tone: 'problem' as const } : bill ? billNews(bill) : null;
  return (
    <Row
      mark={<Mark logo={provider} icon={icon} />}
      title={payment.title}
      detail={[
        payment.day ? `${payment.day} ${month}` : 'Day not known',
        provider === payment.title ? null : provider,
        bill?.paymentMethod === 'MANUAL' ? 'you pay it' : null,
      ].filter(Boolean).join(' · ')}
      value={money(pence(payment.amount))}
      state={news?.text}
      tone={news?.tone}
      onPress={() => router.push(payment.href)}
    />
  );
}

/** What is new about a bill: its contract ends soon, or its price changes. */
function billNews(bill: Bill): { text: string; tone: StatusTone } | null {
  const state = billState(bill);
  if (state.text && (state.tone === 'soon' || state.tone === 'problem')) return { text: state.text, tone: state.tone };
  if (bill.newAmount === null) return null;
  return { text: `${money(bill.newAmount)}${bill.newAmountFrom ? ` from ${shortDate(bill.newAmountFrom)}` : ' soon'}`, tone: 'ok' };
}

/** The bills with no payment this month, or with an amount or a month that is not known. */
function OtherBills({ bills }: { bills: Bill[] }) {
  const router = useRouter();
  if (bills.length === 0) return null;
  return (
    <Card label="Bills with no payment this month">
      {bills.map((bill) => {
        const news = billNews(bill);
        return (
          <Row
            key={bill.id}
            mark={<Mark logo={bill.provider} icon={<BillIcon kind={bill.kind} />} />}
            title={bill.name}
            detail={[bill.provider, paymentText(bill)].filter(Boolean).join(' · ')}
            value={bill.amount !== null ? amountText(bill.amount, bill.frequency) : 'Amount not known'}
            state={news?.text}
            tone={news?.tone}
            onPress={() => router.push({ pathname: '/bills/[id]', params: { id: bill.id } })}
          />
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  today: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
    backgroundColor: hestia.colors.paper,
  },
  todayLabel: { fontFamily: hestia.fonts.bold, fontSize: 13 },
  todayText: { fontSize: 13, color: hestia.colors.muted },
});
