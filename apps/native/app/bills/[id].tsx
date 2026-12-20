import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useAddMeterReading,
  useBills,
  useMeterReadings,
  useTodos,
  type Bill,
  type MeterReading,
  type MeterReadingInput,
} from '@meals_client/core';
import {
  amountText,
  billKindLabel,
  billState,
  hasMeters,
  money,
  paymentText,
  priceChange,
  quantity,
  yearlyUse,
  yearlyCost,
} from '../../components/bills/bills';
import { sourceText } from '../../components/cars/carStatus';
import { EstimateRing } from '../../components/cars/icons';
import { GridRow, Section } from '../../components/cars/parts';
import { changeDate, fromFormDate, shortDate, toFormDate } from '../../components/hestia/dates';
import { numberOrNull } from '../../components/hestia/Form';
import { BackIcon } from '../../components/hestia/icons';
import { STATUS_INK, StatusMark } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfBills } from '../../components/todos/todos';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** One bill, as the "One bill" mockup: what it costs and when, what changes, its meters, and its contract. */
export default function BillScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: bills, isLoading } = useBills();
  const bill = bills?.find((candidate) => candidate.id === id);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="link"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/bills'))}
            style={styles.back}
          >
            <BackIcon />
            <HText style={styles.backLabel}>Bills</HText>
          </Pressable>
          {bill ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/bills/edit', params: { id: bill.id } })}
              style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
            >
              <HText style={styles.editLabel}>Edit</HText>
            </Pressable>
          ) : null}
        </View>
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
        {!isLoading && !bill ? <HText style={styles.note}>This bill is not in your household any more.</HText> : null}
        {bill ? <BillDetails bill={bill} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function BillDetails({ bill }: { bill: Bill }) {
  const { data: todos } = useTodos();
  const { data: readings } = useMeterReadings(bill.id, hasMeters(bill));

  return (
    <>
      <BillHead bill={bill} />
      <NeedsYou todos={todosOfBills(todos, bill.id)} />
      {hasMeters(bill) ? <AddReading bill={bill} /> : null}
      <UseAndPrices bill={bill} readings={readings ?? []} />
      {hasMeters(bill) && readings && readings.length > 0 ? <Readings bill={bill} readings={readings} /> : null}
      <Contract bill={bill} />
      {bill.notes ? (
        <Section title="Notes">
          <HText selectable style={styles.notes}>{bill.notes}</HText>
        </Section>
      ) : null}
      <HText style={styles.note}>
        {[
          readings?.some((reading) => reading.supplierEstimate) ? 'A dashed ring marks an estimate.' : null,
          `Last changed by ${bill.lastChange.name}, ${changeDate(bill.lastChange.at)}.`,
        ]
          .filter(Boolean)
          .join(' ')}
      </HText>
    </>
  );
}

/** The name, the provider, what each payment is and when, a price change, and a problem or a near contract end. */
function BillHead({ bill }: { bill: Bill }) {
  const state = billState(bill);
  const change = priceChange(bill);
  const marked = state.tone === 'soon' || state.tone === 'problem';
  return (
    <View style={styles.head}>
      <HText accessibilityRole="header" style={styles.title}>{bill.name}</HText>
      <HText style={styles.provider}>
        {[bill.provider ?? billKindLabel(bill.kind), bill.accountNumber ? `account ${bill.accountNumber}` : null]
          .filter(Boolean)
          .join(' · ')}
      </HText>
      {bill.amount !== null ? (
        <View style={styles.amountLine}>
          <HText selectable style={styles.amount}>{amountText(bill.amount, bill.frequency)}</HText>
          {paymentText(bill) ? <HText style={styles.payment}>{paymentText(bill)}</HText> : null}
        </View>
      ) : null}
      {change ? (
        <View style={styles.stateLine}>
          <StatusMark tone="soon" size={12} />
          <HText style={[styles.stateText, { color: STATUS_INK.soon }]}>
            {[`${change.text}.`, change.basis ? `${change.basis}.` : null].filter(Boolean).join(' ')}
          </HText>
        </View>
      ) : null}
      {marked && state.text ? (
        <View style={styles.stateLine}>
          <StatusMark tone={state.tone} size={12} />
          <HText style={[styles.stateText, { color: STATUS_INK[state.tone] }]}>{state.text}</HText>
        </View>
      ) : null}
      {marked && state.advice ? <HText style={styles.advice}>{state.advice}</HText> : null}
    </View>
  );
}

const todayIso = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

/**
 * Add a meter reading: electricity and gas for energy, water for water. The member sends it to the
 * supplier too; Hestia keeps it to check the next bill.
 */
function AddReading({ bill }: { bill: Bill }) {
  const add = useAddMeterReading(bill.id);
  const energy = bill.kind === 'ENERGY';
  const [readOn, setReadOn] = useState(toFormDate(todayIso()));
  const [electricity, setElectricity] = useState('');
  const [gas, setGas] = useState('');
  const [water, setWater] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const read = (): MeterReadingInput | string => {
    const on = fromFormDate(readOn);
    if (!on) return 'Type the date as day/month/year, for example 31/12/2026.';
    const values = energy
      ? { electricityKwh: numberOrNull(electricity), gasM3: numberOrNull(gas) }
      : { waterM3: numberOrNull(water) };
    if (Object.values(values).includes(undefined)) return 'Type each reading as a number, as the meter shows it.';
    if (Object.values(values).every((value) => value === null)) return 'Type at least one reading.';
    return { readOn: on, ...values };
  };

  const onSave = async () => {
    const input = read();
    if (typeof input === 'string') {
      setMessage(input);
      return;
    }
    setMessage(null);
    try {
      await add.mutateAsync(input);
      setElectricity('');
      setGas('');
      setWater('');
      setMessage('Saved. Send it to the supplier too.');
    } catch {
      setMessage('The reading was not saved. Try again.');
    }
  };

  return (
    <Section title="Add a meter reading">
      <View style={styles.form}>
        <HText style={styles.formHint}>
          {`Add it here, then send it to ${bill.provider ?? 'the supplier'}. Hestia keeps it to check the next bill.`}
        </HText>
        <View style={styles.fields}>
          {energy ? (
            <>
              <View style={styles.field}>
                <TextField label="Electricity, kWh" value={electricity} onChangeText={setElectricity} keyboardType="number-pad" />
              </View>
              <View style={styles.field}>
                <TextField label="Gas, m³" value={gas} onChangeText={setGas} keyboardType="decimal-pad" />
              </View>
            </>
          ) : (
            <View style={styles.field}>
              <TextField label="Water, m³" value={water} onChangeText={setWater} keyboardType="decimal-pad" />
            </View>
          )}
        </View>
        <TextField label="Read on (dd/mm/yyyy)" value={readOn} onChangeText={setReadOn} keyboardType="numbers-and-punctuation" />
        {message ? <HText accessibilityLiveRegion="polite" style={styles.formMessage}>{message}</HText> : null}
        <Button label="Save reading" onPress={onSave} loading={add.isPending} />
      </View>
    </Section>
  );
}

/** Use a year from the readings, and the tariff. Only an energy bill offers a comparison. */
function UseAndPrices({ bill, readings }: { bill: Bill; readings: MeterReading[] }) {
  const router = useRouter();
  const use = yearlyUse(readings);
  const rows = [
    use.electricityKwh !== null ? { label: 'Electricity', value: `${quantity(use.electricityKwh, 'kWh')} a year` } : null,
    use.gasM3 !== null ? { label: 'Gas', value: `${quantity(use.gasM3, 'm³')} a year` } : null,
    use.waterM3 !== null ? { label: 'Water', value: `${quantity(use.waterM3, 'm³')} a year` } : null,
    bill.tariff ? { label: 'Tariff', value: bill.tariff } : null,
  ].filter((row): row is { label: string; value: string } => row !== null);
  if (rows.length === 0) return null;
  return (
    <Section title="Use and prices">
      {rows.map((row) => (
        <GridRow key={row.label} label={row.label}>{row.value}</GridRow>
      ))}
      {bill.kind === 'ENERGY' ? (
        <View style={styles.compare}>
          <HText style={styles.compareText}>A fixed deal can cost less. </HText>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: 'bills' } })}
          >
            <HText style={styles.link}>Ask Hestia to compare</HText>
          </Pressable>
        </View>
      ) : null}
    </Section>
  );
}

/** The readings, newest first. A reading the supplier estimated has a dashed ring. */
function Readings({ bill, readings }: { bill: Bill; readings: MeterReading[] }) {
  const columns =
    bill.kind === 'ENERGY'
      ? [
          { title: 'Electricity', value: (reading: MeterReading) => reading.electricityKwh, unit: 'kWh' as const },
          { title: 'Gas', value: (reading: MeterReading) => reading.gasM3, unit: 'm³' as const },
        ]
      : [{ title: 'Water', value: (reading: MeterReading) => reading.waterM3, unit: 'm³' as const }];
  return (
    <Section title="Meter readings">
      <View style={styles.tableRow}>
        <HText style={[styles.th, styles.dateCell]}>Date</HText>
        {columns.map((column) => (
          <HText key={column.title} style={[styles.th, styles.numberCell]}>{column.title}</HText>
        ))}
        <HText style={[styles.th, styles.byCell]}>By</HText>
      </View>
      {readings.map((reading) => (
        <View key={reading.id} style={styles.tableRow}>
          <HText style={[styles.td, styles.dateCell]}>{shortDate(reading.readOn)}</HText>
          {columns.map((column) => {
            const value = column.value(reading);
            return (
              <HText key={column.title} style={[styles.td, styles.numberCell]}>
                {value !== null ? quantity(value, column.unit) : '–'}
              </HText>
            );
          })}
          <View style={[styles.byCell, styles.by]}>
            {reading.supplierEstimate ? <EstimateRing size={9} color={hestia.colors.stoneLight} /> : null}
            <HText style={[styles.td, reading.supplierEstimate && styles.muted]} numberOfLines={1}>{reading.by}</HText>
          </View>
        </View>
      ))}
    </Section>
  );
}

/** The contract and the payment details. */
function Contract({ bill }: { bill: Bill }) {
  const yearly = yearlyCost(bill);
  const endsSource = sourceText(bill.contractEndsOnSource ?? null, bill.contractEndsOnBasis ?? null);
  return (
    <Section title="Contract">
      <GridRow label="Kind">{billKindLabel(bill.kind)}</GridRow>
      {bill.contractEndsOn ? (
        <GridRow label={bill.kind === 'MORTGAGE' ? 'Fixed rate to' : 'Ends'}>
          <View>
            <HText style={styles.value}>{shortDate(bill.contractEndsOn)}</HText>
            {endsSource ? <HText style={styles.source}>{endsSource}</HText> : null}
          </View>
        </GridRow>
      ) : (
        <GridRow label="Ends">No end date</GridRow>
      )}
      {paymentText(bill) ? <GridRow label="Paid">{paymentText(bill)!}</GridRow> : null}
      {yearly !== null ? <GridRow label="A year">{money(Math.round(yearly * 100) / 100)}</GridRow> : null}
      {bill.accountNumber ? <GridRow strong label="Account">{bill.accountNumber}</GridRow> : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: {
    width: '100%',
    maxWidth: hestia.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: hestia.gutter,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  editButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.surface,
  },
  editLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  head: { gap: 4 },
  title: { fontFamily: hestia.fonts.bold, fontSize: 26, lineHeight: 32 },
  provider: { fontSize: 13, color: hestia.colors.stone },
  amountLine: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8, marginTop: 8 },
  amount: { fontFamily: hestia.fonts.semiBold, fontSize: 22 },
  payment: { fontSize: 13, color: hestia.colors.muted },
  stateLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  stateText: { flexShrink: 1, fontSize: 13 },
  advice: { fontSize: 13, lineHeight: 19, color: hestia.colors.inkSoft },
  form: { gap: hestia.spacing.md, paddingTop: 4, paddingHorizontal: 14, paddingBottom: 14 },
  formHint: { fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  fields: { flexDirection: 'row', gap: hestia.spacing.sm },
  field: { flex: 1, minWidth: 0 },
  formMessage: { fontSize: 13, color: hestia.colors.stone },
  compare: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingTop: 9,
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  compareText: { fontSize: 13, color: hestia.colors.stone },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 13, color: hestia.colors.emberDeep },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  th: { fontFamily: hestia.fonts.semiBold, fontSize: 12, color: hestia.colors.muted },
  td: { fontSize: 13 },
  dateCell: { width: 56 },
  numberCell: { flex: 1, textAlign: 'right' },
  byCell: { width: 76 },
  by: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  muted: { color: hestia.colors.muted },
  value: { fontSize: 14 },
  source: { marginTop: 2, fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  notes: { paddingHorizontal: 14, paddingBottom: 12, fontSize: 13, lineHeight: 19, color: hestia.colors.inkSoft },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
