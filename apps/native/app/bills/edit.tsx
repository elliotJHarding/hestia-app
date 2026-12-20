import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import {
  useBills,
  useDeleteBill,
  useSaveBill,
  type Bill,
  type BillFrequency,
  type BillInput,
  type BillKind,
  type PaymentMethod,
} from '@meals_client/core';
import { BILL_FREQUENCIES, BILL_KINDS, PAYMENT_METHODS } from '../../components/bills/bills';
import { DeleteButton } from '../../components/hestia/AreaCard';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { Choices, FormScreen, numberOrNull, numberText, textOrNull } from '../../components/hestia/Form';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Add a bill, or edit one (?id=). */
export default function EditBillScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: bills, isLoading } = useBills();
  const bill = id ? bills?.find((candidate) => candidate.id === id) : undefined;

  if (id && isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  return <BillForm key={id ?? 'new'} bill={bill} />;
}

/** A whole number in a range, or null when blank, or undefined when it is not one. */
function wholeIn(text: string, min: number, max: number): number | null | undefined {
  const value = numberOrNull(text);
  if (value === null || value === undefined) return value;
  return Number.isInteger(value) && value >= min && value <= max ? value : undefined;
}

function BillForm({ bill }: { bill: Bill | undefined }) {
  const router = useRouter();
  const save = useSaveBill();
  const remove = useDeleteBill();

  const [kind, setKind] = useState<BillKind | null>(bill?.kind ?? null);
  const [name, setName] = useState(bill?.name ?? '');
  const [provider, setProvider] = useState(bill?.provider ?? '');
  const [accountNumber, setAccountNumber] = useState(bill?.accountNumber ?? '');
  const [amount, setAmount] = useState(numberText(bill?.amount ?? null));
  const [frequency, setFrequency] = useState<BillFrequency | null>(bill?.frequency ?? null);
  const [paymentsPerYear, setPaymentsPerYear] = useState(numberText(bill?.paymentsPerYear ?? null));
  const [paymentDay, setPaymentDay] = useState(numberText(bill?.paymentDay ?? null));
  const [paymentMonth, setPaymentMonth] = useState(numberText(bill?.paymentMonth ?? null));
  const [method, setMethod] = useState<PaymentMethod | null>(bill?.paymentMethod ?? null);
  const [contractEnds, setContractEnds] = useState(toFormDate(bill?.contractEndsOn ?? null));
  const [newAmount, setNewAmount] = useState(numberText(bill?.newAmount ?? null));
  const [newAmountFrom, setNewAmountFrom] = useState(toFormDate(bill?.newAmountFrom ?? null));
  const [tariff, setTariff] = useState(bill?.tariff ?? '');
  const [notes, setNotes] = useState(bill?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const hasMonth = frequency === 'ANNUAL' || frequency === 'QUARTERLY';

  const read = (): BillInput | string => {
    if (!kind) return 'Choose what kind of bill it is.';
    if (!name.trim()) return 'Give the bill a name, for example Gas and electricity.';
    const amounts = { amount: numberOrNull(amount), newAmount: numberOrNull(newAmount) };
    if (Object.values(amounts).includes(undefined)) return 'Type amounts in pounds, for example 118.50.';
    const dates = { contractEndsOn: fromFormDate(contractEnds), newAmountFrom: fromFormDate(newAmountFrom) };
    if (Object.values(dates).includes(undefined)) return 'Type each date as day/month/year, for example 31/03/2027.';
    const day = wholeIn(paymentDay, 1, 31);
    if (day === undefined) return 'The payment day is a day of the month, 1 to 31.';
    const month = hasMonth ? wholeIn(paymentMonth, 1, 12) : null;
    if (month === undefined) return 'The payment month is a number, 1 to 12.';
    const payments = wholeIn(paymentsPerYear, 1, 52);
    if (payments === undefined) return 'Type the payments a year as a whole number, for example 10.';
    const endsChanged = (dates.contractEndsOn ?? null) !== (bill?.contractEndsOn ?? null);
    return {
      kind,
      name: name.trim(),
      provider: textOrNull(provider),
      accountNumber: textOrNull(accountNumber),
      amount: amounts.amount ?? null,
      frequency,
      paymentsPerYear: payments,
      paymentDay: day,
      paymentMonth: month,
      paymentMethod: method,
      contractEndsOn: dates.contractEndsOn ?? null,
      // A member who changes the date leaves its source and basis out: the server makes the date theirs.
      contractEndsOnSource: endsChanged ? undefined : bill?.contractEndsOnSource,
      contractEndsOnBasis: endsChanged ? undefined : bill?.contractEndsOnBasis,
      newAmount: amounts.newAmount ?? null,
      newAmountFrom: amounts.newAmount === null ? null : (dates.newAmountFrom ?? null),
      newAmountBasis: amounts.newAmount === bill?.newAmount ? bill?.newAmountBasis : undefined,
      tariff: textOrNull(tariff),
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
      await save.mutateAsync({ id: bill?.id, input });
      router.back();
    } catch {
      setError('The bill was not saved. Try again.');
    }
  };

  const onDelete = async () => {
    if (!bill) return;
    try {
      await remove.mutateAsync(bill.id);
      router.dismissTo('/bills');
    } catch {
      setError('The bill was not deleted. Try again.');
    }
  };

  return (
    <FormScreen
      backLabel="Bills"
      backHref="/bills"
      title={bill ? `Edit ${bill.name}` : 'Add bill'}
      onSave={onSave}
      saving={save.isPending}
      error={error}
      footer={bill ? <DeleteButton label="Delete this bill and its readings" onConfirm={onDelete} busy={remove.isPending} /> : null}
    >
      <Choices label="Kind" options={BILL_KINDS} value={kind} onChange={setKind} />
      <TextField label="Name" value={name} onChangeText={setName} placeholder="Gas and electricity" />
      <TextField label="Provider" value={provider} onChangeText={setProvider} placeholder="Octopus Energy" />
      <TextField label="Account number" value={accountNumber} onChangeText={setAccountNumber} />
      <TextField label="Each payment (£)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <Choices label="Paid" options={BILL_FREQUENCIES} value={frequency} onChange={setFrequency} optional />
      <TextField
        label="Payments a year, if not the usual (council tax is often 10)"
        value={paymentsPerYear}
        onChangeText={setPaymentsPerYear}
        keyboardType="number-pad"
      />
      <TextField label="Day of the month it goes out" value={paymentDay} onChangeText={setPaymentDay} keyboardType="number-pad" />
      {hasMonth ? (
        <TextField
          label={frequency === 'ANNUAL' ? 'Month it goes out (1 to 12)' : 'Month of the first quarter (1 to 12)'}
          value={paymentMonth}
          onChangeText={setPaymentMonth}
          keyboardType="number-pad"
        />
      ) : null}
      <Choices label="How it is paid" options={PAYMENT_METHODS} value={method} onChange={setMethod} optional />
      <TextField
        label={kind === 'MORTGAGE' ? 'Fixed rate ends (dd/mm/yyyy)' : 'Contract ends (dd/mm/yyyy)'}
        value={contractEnds}
        onChangeText={setContractEnds}
        keyboardType="numbers-and-punctuation"
      />
      <TextField label="New price, if the provider announced one (£)" value={newAmount} onChangeText={setNewAmount} keyboardType="decimal-pad" />
      {newAmount.trim() ? (
        <TextField label="New price from (dd/mm/yyyy)" value={newAmountFrom} onChangeText={setNewAmountFrom} keyboardType="numbers-and-punctuation" />
      ) : null}
      <TextField label="Tariff" value={tariff} onChangeText={setTariff} placeholder="Flexible Octopus: 24.50p a kWh, 53.00p a day" />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
    </FormScreen>
  );
}
