import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import {
  useDeleteHouseItem,
  useHouseItems,
  useSaveHouseItem,
  type HouseItem,
  type HouseItemInput,
  type HouseItemKind,
} from '@meals_client/core';
import { DeleteButton } from '../../components/hestia/AreaCard';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { Choices, FormScreen, numberOrNull, numberText, textOrNull } from '../../components/hestia/Form';
import { HOUSE_ITEM_KINDS } from '../../components/house/house';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Add a safety check, an appliance or a tradesperson (?kind=), or edit one (?id=). */
export default function EditHouseItemScreen() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: HouseItemKind }>();
  const { data: items, isLoading } = useHouseItems();
  const item = id ? items?.find((candidate) => candidate.id === id) : undefined;

  if (id && isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  return <HouseItemForm key={id ?? kind ?? 'new'} item={item} startKind={kind ?? null} />;
}

/** What each kind calls its fields: one item type, three meanings. */
const WORDS: Record<HouseItemKind, {
  noun: string;
  name: string;
  detail: string;
  lastDone: string;
  dueOn: string | null;
  cost: string;
}> = {
  CHECK: {
    noun: 'safety check',
    name: 'Boiler service',
    detail: 'Who does it (optional)',
    lastDone: 'Last done (dd/mm/yyyy)',
    dueOn: 'Next due (dd/mm/yyyy)',
    cost: 'Last cost (£)',
  },
  APPLIANCE: {
    noun: 'appliance',
    name: 'Washing machine',
    detail: 'Make and model',
    lastDone: 'Bought on (dd/mm/yyyy)',
    dueOn: 'Warranty ends (dd/mm/yyyy)',
    cost: 'Price paid (£)',
  },
  CONTACT: {
    noun: 'tradesperson',
    name: 'Plumber',
    detail: 'Their name',
    lastDone: 'Last job on (dd/mm/yyyy)',
    dueOn: null,
    cost: 'Cost of the last job (£)',
  },
};

function HouseItemForm({ item, startKind }: { item: HouseItem | undefined; startKind: HouseItemKind | null }) {
  const router = useRouter();
  const save = useSaveHouseItem();
  const remove = useDeleteHouseItem();

  const [kind, setKind] = useState<HouseItemKind | null>(item?.kind ?? startKind);
  const [name, setName] = useState(item?.name ?? '');
  const [detail, setDetail] = useState(item?.detail ?? '');
  const [lastDone, setLastDone] = useState(toFormDate(item?.lastDone ?? null));
  const [dueOn, setDueOn] = useState(toFormDate(item?.dueOn ?? null));
  const [everyMonths, setEveryMonths] = useState(numberText(item?.everyMonths ?? null));
  const [phone, setPhone] = useState(item?.phone ?? '');
  const [cost, setCost] = useState(numberText(item?.cost ?? null));
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const words = kind ? WORDS[kind] : null;

  const read = (): HouseItemInput | string => {
    if (!kind) return 'Choose what to add.';
    if (!name.trim()) return `Give it a name, for example ${WORDS[kind].name}.`;
    const dates = { lastDone: fromFormDate(lastDone), dueOn: kind === 'CONTACT' ? null : fromFormDate(dueOn) };
    if (Object.values(dates).includes(undefined)) return 'Type each date as day/month/year, for example 14/11/2025.';
    const every = kind === 'CHECK' ? numberOrNull(everyMonths) : null;
    if (every === undefined || (every !== null && (every < 1 || every > 240 || !Number.isInteger(every)))) {
      return 'Type how often in whole months, 1 to 240. A year is 12.';
    }
    const amount = numberOrNull(cost);
    if (amount === undefined) return 'Type the cost as an amount in pounds, for example 180.';
    // A new last date with the same next date: leave the next date out, so that Hestia works it out
    // from how often the check repeats.
    const nextFromLast = kind === 'CHECK' && every !== null && dates.lastDone !== item?.lastDone && dates.dueOn === item?.dueOn;
    const dueChanged = dates.dueOn !== (item?.dueOn ?? null);
    return {
      kind,
      name: name.trim(),
      detail: textOrNull(detail),
      lastDone: dates.lastDone ?? null,
      dueOn: nextFromLast ? null : (dates.dueOn ?? null),
      // A member who changes the date leaves its source and basis out: the server makes the date theirs.
      dueOnSource: dueChanged || nextFromLast ? undefined : item?.dueOnSource,
      dueOnBasis: dueChanged || nextFromLast ? undefined : item?.dueOnBasis,
      everyMonths: every,
      phone: kind === 'CONTACT' ? textOrNull(phone) : null,
      cost: amount,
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
      await save.mutateAsync({ id: item?.id, input });
      router.back();
    } catch {
      setError('That was not saved. Try again.');
    }
  };

  const onDelete = async () => {
    if (!item) return;
    try {
      await remove.mutateAsync(item.id);
      router.back();
    } catch {
      setError('That was not deleted. Try again.');
    }
  };

  return (
    <FormScreen
      backLabel="House"
      backHref="/house"
      title={item ? `Edit ${item.name}` : words ? `Add a ${words.noun}` : 'Add to the house'}
      onSave={onSave}
      saving={save.isPending}
      error={error}
      footer={item ? <DeleteButton label="Delete this" onConfirm={onDelete} busy={remove.isPending} /> : null}
    >
      {item ? null : <Choices label="What is it" options={HOUSE_ITEM_KINDS} value={kind} onChange={setKind} />}
      {words ? (
        <>
          <TextField label="Name" value={name} onChangeText={setName} placeholder={words.name} />
          <TextField label={words.detail} value={detail} onChangeText={setDetail} />
          {kind === 'CONTACT' ? (
            <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          ) : null}
          {kind === 'CHECK' ? (
            <TextField label="How often (months)" value={everyMonths} onChangeText={setEveryMonths} keyboardType="number-pad" placeholder="12" />
          ) : null}
          <TextField label={words.lastDone} value={lastDone} onChangeText={setLastDone} keyboardType="numbers-and-punctuation" />
          {words.dueOn ? (
            <TextField label={words.dueOn} value={dueOn} onChangeText={setDueOn} keyboardType="numbers-and-punctuation" />
          ) : null}
          <TextField label={words.cost} value={cost} onChangeText={setCost} keyboardType="decimal-pad" />
          <TextField label={kind === 'CONTACT' ? 'The last job, or notes' : 'Notes'} value={notes} onChangeText={setNotes} multiline />
        </>
      ) : null}
    </FormScreen>
  );
}
