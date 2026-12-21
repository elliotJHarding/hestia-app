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
import { BillIcon } from '../../components/bills/BillIcon';
import { GaugeIcon } from '../../components/cars/icons';
import { changeDate, fromFormDate, shortDate, toFormDate } from '../../components/hestia/dates';
import { numberOrNull } from '../../components/hestia/Form';
import { BackIcon } from '../../components/hestia/icons';
import { Card, FactRow, LinkRow, Mark, Row } from '../../components/hestia/Row';
import { STATUS_INK, StatusMark } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { DropIcon } from '../../components/house/icons';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfBills } from '../../components/todos/todos';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { contentColumn, hestia } from '../../theme/hestia';

/** One bill: what it costs and when, what changes, its contract, and its meter. */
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
      <Facts bill={bill} readings={readings ?? []} />
      {hasMeters(bill) ? <Meter bill={bill} readings={readings ?? []} /> : null}
      <HText style={styles.note}>
        {`Last changed by ${bill.lastChange.name}, ${changeDate(bill.lastChange.at)}.`}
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
      <View style={styles.headLine}>
        <Mark large logo={bill.provider} icon={<BillIcon kind={bill.kind} size={28} />} />
        <View style={styles.headText}>
          <HText accessibilityRole="header" style={styles.title}>{bill.name}</HText>
          <HText style={styles.provider}>{bill.provider ?? billKindLabel(bill.kind)}</HText>
        </View>
      </View>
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
    <View style={styles.form}>
      <HText style={styles.formHint}>
        {`Read the meter? Add it here, then send it to ${bill.provider ?? 'the supplier'}. Hestia keeps it to check the next bill.`}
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
  );
}

/** What the household uses, the contract and the payment details. Only an energy bill offers a comparison. */
function Facts({ bill, readings }: { bill: Bill; readings: MeterReading[] }) {
  const router = useRouter();
  const use = yearlyUse(readings);
  const yearly = yearlyCost(bill);
  const endsSource = sourceText(bill.contractEndsOnSource ?? null, bill.contractEndsOnBasis ?? null);
  return (
    <Card label="About this bill">
      {yearly !== null ? <FactRow label="Cost a year">{money(Math.round(yearly * 100) / 100)}</FactRow> : null}
      <FactRow label={bill.kind === 'MORTGAGE' ? 'Fixed rate ends' : 'Contract ends'}>
        <HText style={styles.value}>{bill.contractEndsOn ? shortDate(bill.contractEndsOn) : 'No end date'}</HText>
        {endsSource ? <HText style={styles.source}>{endsSource}</HText> : null}
      </FactRow>
      {bill.accountNumber ? <FactRow strong label="Account number">{bill.accountNumber}</FactRow> : null}
      {use.electricityKwh !== null ? <FactRow label="Electricity used">{`${quantity(use.electricityKwh, 'kWh')} a year`}</FactRow> : null}
      {use.gasM3 !== null ? <FactRow label="Gas used">{`${quantity(use.gasM3, 'm³')} a year`}</FactRow> : null}
      {use.waterM3 !== null ? <FactRow label="Water used">{`${quantity(use.waterM3, 'm³')} a year`}</FactRow> : null}
      {bill.tariff ? <FactRow label="Tariff">{bill.tariff}</FactRow> : null}
      {bill.notes ? <FactRow label="Notes">{bill.notes}</FactRow> : null}
      {bill.kind === 'ENERGY' ? (
        <LinkRow
          label="Ask Hestia to compare energy deals"
          onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: 'bills' } })}
        />
      ) : null}
    </Card>
  );
}

/** The meter readings, newest first, then the form to add one. */
function Meter({ bill, readings }: { bill: Bill; readings: MeterReading[] }) {
  return (
    <Card label="Meter readings">
      {readings.map((reading) => (
        <Row
          key={reading.id}
          mark={<Mark icon={bill.kind === 'WATER' ? <DropIcon size={20} /> : <GaugeIcon />} />}
          title={readingText(reading)}
          detail={`Read ${shortDate(reading.readOn)} · ${reading.supplierEstimate ? 'an estimate by' : 'by'} ${reading.by}`}
        />
      ))}
      <AddReading bill={bill} />
    </Card>
  );
}

/** "18,240 kWh electricity, 2,310 m³ gas". */
const readingText = ({ electricityKwh, gasM3, waterM3 }: MeterReading) =>
  [
    electricityKwh !== null ? `${quantity(electricityKwh, 'kWh')} electricity` : null,
    gasM3 !== null ? `${quantity(gasM3, 'm³')} gas` : null,
    waterM3 !== null ? `${quantity(waterM3, 'm³')} water` : null,
  ]
    .filter(Boolean)
    .join(', ');

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: {
    ...contentColumn,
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
  headLine: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontFamily: hestia.fonts.bold, fontSize: 26, lineHeight: 32 },
  provider: { fontSize: 13, color: hestia.colors.stone },
  amountLine: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8, marginTop: 8 },
  amount: { fontFamily: hestia.fonts.semiBold, fontSize: 22 },
  payment: { fontSize: 13, color: hestia.colors.muted },
  stateLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  stateText: { flexShrink: 1, fontSize: 13 },
  advice: { fontSize: 13, lineHeight: 19, color: hestia.colors.inkSoft },
  form: { gap: hestia.spacing.md, padding: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  formHint: { fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  fields: { flexDirection: 'row', gap: hestia.spacing.sm },
  field: { flex: 1, minWidth: 0 },
  formMessage: { fontSize: 13, color: hestia.colors.stone },
  value: { fontSize: 14 },
  source: { marginTop: 2, fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
