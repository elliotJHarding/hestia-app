import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import {
  useDeleteInsurancePolicy,
  useInsurancePolicies,
  useSaveInsurancePolicy,
  useVehicles,
  type InsurancePolicy,
  type InsurancePolicyInput,
  type PolicyKind,
  type PremiumFrequency,
} from '@meals_client/core';
import { DeleteButton } from '../../components/hestia/AreaCard';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { Choices, FormScreen, numberOrNull, numberText, textOrNull } from '../../components/hestia/Form';
import { POLICY_KINDS, PREMIUM_FREQUENCIES } from '../../components/hestia/insurance';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Add a policy, or edit one (?id=). */
export default function EditPolicyScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: policies, isLoading } = useInsurancePolicies();
  const policy = id ? policies?.find((candidate) => candidate.id === id) : undefined;

  if (id && isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  return <PolicyForm key={id ?? 'new'} policy={policy} />;
}

function PolicyForm({ policy }: { policy: InsurancePolicy | undefined }) {
  const router = useRouter();
  const save = useSaveInsurancePolicy();
  const remove = useDeleteInsurancePolicy();
  const { data: vehicles } = useVehicles();

  const [kind, setKind] = useState<PolicyKind | null>(policy?.kind ?? null);
  const [name, setName] = useState(policy?.name ?? '');
  const [provider, setProvider] = useState(policy?.provider ?? '');
  const [policyNumber, setPolicyNumber] = useState(policy?.policyNumber ?? '');
  const [vehicleId, setVehicleId] = useState<string | null>(policy?.vehicleId ?? null);
  const [coverSummary, setCoverSummary] = useState(policy?.coverSummary ?? '');
  const [renewal, setRenewal] = useState(toFormDate(policy?.renewalDate ?? null));
  const [premium, setPremium] = useState(numberText(policy?.premium ?? null));
  const [frequency, setFrequency] = useState<PremiumFrequency | null>(policy?.premiumFrequency ?? null);
  const [renewalPrice, setRenewalPrice] = useState(numberText(policy?.renewalPremium ?? null));
  const [renewalFrequency, setRenewalFrequency] = useState<PremiumFrequency | null>(
    policy?.renewalPremiumFrequency ?? null,
  );
  const [notes, setNotes] = useState(policy?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const vehicleOptions = (vehicles ?? []).map((vehicle) => ({ value: vehicle.id, label: vehicle.name }));

  const read = (): InsurancePolicyInput | string => {
    if (!kind) return 'Choose what the policy covers.';
    if (!name.trim()) return 'Give the policy a name, for example Home insurance.';
    const renewalDate = fromFormDate(renewal);
    if (renewalDate === undefined) return 'Type the renewal date as day/month/year, for example 03/04/2027.';
    const premiumAmount = numberOrNull(premium);
    if (premiumAmount === undefined) return 'Type the premium as an amount in pounds, for example 38.50.';
    const renewalAmount = numberOrNull(renewalPrice);
    if (renewalAmount === undefined) return 'Type the renewal price as an amount in pounds, for example 326.02.';
    return {
      renewalDateSource: policy?.renewalDateSource,
      renewalDateBasis: policy?.renewalDateBasis,
      status: policy?.status,
      namedDrivers: policy?.namedDrivers,
      helpPhone: policy?.helpPhone,
      helpPhoneSource: policy?.helpPhoneSource,
      helpPhoneBasis: policy?.helpPhoneBasis,
      // The server takes breakdown cover on a BREAKDOWN policy only.
      breakdownCover: kind === 'BREAKDOWN' ? policy?.breakdownCover : null,
      kind,
      name: name.trim(),
      provider: textOrNull(provider),
      policyNumber: textOrNull(policyNumber),
      vehicleId: kind === 'CAR' || kind === 'BREAKDOWN' ? vehicleId : null,
      coverSummary: textOrNull(coverSummary),
      renewalDate,
      premium: premiumAmount,
      premiumFrequency: premiumAmount === null ? null : frequency,
      renewalPremium: renewalAmount,
      renewalPremiumFrequency: renewalAmount === null ? null : renewalFrequency,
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
      await save.mutateAsync({ id: policy?.id, input });
      router.back();
    } catch {
      setError('The policy was not saved. Try again.');
    }
  };

  const onDelete = async () => {
    if (!policy) return;
    try {
      await remove.mutateAsync(policy.id);
      router.back();
    } catch {
      setError('The policy was not deleted. Try again.');
    }
  };

  return (
    <FormScreen
      backLabel="Insurance"
      backHref="/insurance"
      title={policy ? `Edit ${policy.name}` : 'Add policy'}
      onSave={onSave}
      saving={save.isPending}
      error={error}
      footer={policy ? <DeleteButton label="Delete this policy" onConfirm={onDelete} busy={remove.isPending} /> : null}
    >
      <Choices label="Cover" options={POLICY_KINDS} value={kind} onChange={setKind} />
      <TextField label="Name" value={name} onChangeText={setName} placeholder="Home insurance" />
      <TextField label="Provider" value={provider} onChangeText={setProvider} />
      <TextField label="Policy number" value={policyNumber} onChangeText={setPolicyNumber} autoCapitalize="characters" />
      {(kind === 'CAR' || kind === 'BREAKDOWN') && vehicleOptions.length > 0 ? (
        <Choices label="Car" options={vehicleOptions} value={vehicleId} onChange={setVehicleId} optional />
      ) : null}
      <TextField label="What it covers" value={coverSummary} onChangeText={setCoverSummary} />
      <TextField label="Renewal date (dd/mm/yyyy)" value={renewal} onChangeText={setRenewal} keyboardType="numbers-and-punctuation" />
      <TextField label="Premium (£)" value={premium} onChangeText={setPremium} keyboardType="decimal-pad" />
      <Choices label="Paid" options={PREMIUM_FREQUENCIES} value={frequency} onChange={setFrequency} optional />
      <TextField
        label="Renewal price (£), from the renewal letter"
        value={renewalPrice}
        onChangeText={setRenewalPrice}
        keyboardType="decimal-pad"
      />
      {renewalPrice.trim() ? (
        <Choices
          label="Renewal price paid (if not as above)"
          options={PREMIUM_FREQUENCIES}
          value={renewalFrequency}
          onChange={setRenewalFrequency}
          optional
        />
      ) : null}
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
    </FormScreen>
  );
}
