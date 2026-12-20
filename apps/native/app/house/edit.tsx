import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useHouse, useSaveHouse, type House, type HouseInput } from '@meals_client/core';
import { fromFormDate, toFormDate } from '../../components/hestia/dates';
import { Choices, FormScreen, numberOrNull, numberText, textOrNull } from '../../components/hestia/Form';
import { HText, SectionLabel } from '../../components/hestia/Text';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

const TENURES = [
  { value: 'OWNED', label: 'We own it' },
  { value: 'RENTED', label: 'We rent it' },
] as const;

/** The house: its address and facts, and where things are for the "Something wrong?" screen. */
export default function EditHouseScreen() {
  const { data: house, isLoading } = useHouse();
  if (isLoading) return <ActivityIndicator color={hestia.colors.ember} style={{ marginTop: 48 }} />;
  return <HouseForm house={house ?? null} />;
}

/** A letter in a range, like a council tax band (A to I): blank is null, anything else is undefined. */
function letterOrNull(text: string, last: string): string | null | undefined {
  const letter = text.trim().toUpperCase();
  if (!letter) return null;
  return /^[A-Z]$/.test(letter) && letter <= last ? letter : undefined;
}

function HouseForm({ house }: { house: House | null }) {
  const router = useRouter();
  const save = useSaveHouse();

  const [address, setAddress] = useState(house?.address ?? '');
  const [postcode, setPostcode] = useState(house?.postcode ?? '');
  const [propertyType, setPropertyType] = useState(house?.propertyType ?? '');
  const [bedrooms, setBedrooms] = useState(numberText(house?.bedrooms ?? null));
  const [floorArea, setFloorArea] = useState(numberText(house?.floorAreaM2 ?? null));
  const [tenure, setTenure] = useState<HouseInput['tenure']>(house?.tenure ?? null);
  const [since, setSince] = useState(toFormDate(house?.since ?? null));
  const [councilTaxBand, setCouncilTaxBand] = useState(house?.councilTaxBand ?? '');
  const [council, setCouncil] = useState(house?.council ?? '');
  const [energyRating, setEnergyRating] = useState(house?.energyRating ?? '');
  const [energyScore, setEnergyScore] = useState(numberText(house?.energyScore ?? null));
  const [energyValidUntil, setEnergyValidUntil] = useState(toFormDate(house?.energyValidUntil ?? null));
  const [heating, setHeating] = useState(house?.heating ?? '');
  const [stopcock, setStopcock] = useState(house?.stopcock ?? '');
  const [fuseBox, setFuseBox] = useState(house?.fuseBox ?? '');
  const [gasMeter, setGasMeter] = useState(house?.gasMeter ?? '');
  const [electricityMeter, setElectricityMeter] = useState(house?.electricityMeter ?? '');
  const [spareKey, setSpareKey] = useState(house?.spareKey ?? '');
  const [notes, setNotes] = useState(house?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const read = (): HouseInput | string => {
    const dates = { since: fromFormDate(since), energyValidUntil: fromFormDate(energyValidUntil) };
    if (Object.values(dates).includes(undefined)) return 'Type each date as day/month/year, for example 01/06/2018.';
    const numbers = { bedrooms: numberOrNull(bedrooms), floorAreaM2: numberOrNull(floorArea), energyScore: numberOrNull(energyScore) };
    if (Object.values(numbers).includes(undefined)) return 'Type bedrooms, floor area and energy score as numbers.';
    const band = letterOrNull(councilTaxBand, 'I');
    if (band === undefined) return 'The council tax band is one letter, A to I.';
    const rating = letterOrNull(energyRating, 'G');
    if (rating === undefined) return 'The energy rating is one letter, A to G.';
    return {
      address: textOrNull(address),
      postcode: textOrNull(postcode)?.toUpperCase() ?? null,
      propertyType: textOrNull(propertyType),
      bedrooms: numbers.bedrooms ?? null,
      floorAreaM2: numbers.floorAreaM2 ?? null,
      tenure,
      since: dates.since ?? null,
      councilTaxBand: band,
      council: textOrNull(council),
      energyRating: rating,
      energyScore: numbers.energyScore ?? null,
      energyValidUntil: dates.energyValidUntil ?? null,
      heating: textOrNull(heating),
      stopcock: textOrNull(stopcock),
      fuseBox: textOrNull(fuseBox),
      gasMeter: textOrNull(gasMeter),
      electricityMeter: textOrNull(electricityMeter),
      spareKey: textOrNull(spareKey),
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
      await save.mutateAsync(input);
      router.back();
    } catch {
      setError('The house was not saved. Try again.');
    }
  };

  return (
    <FormScreen
      backLabel="House"
      backHref="/house"
      title={house ? 'Edit the house' : 'Add your address'}
      onSave={onSave}
      saving={save.isPending}
      error={error}
    >
      <TextField label="Address" value={address} onChangeText={setAddress} placeholder="9 Example Close, Wokingham" />
      <HText style={styles.hint}>
        With a new address, Hestia draws the house from Google Street View.
      </HText>
      <TextField label="Postcode" value={postcode} onChangeText={setPostcode} autoCapitalize="characters" />
      <TextField label="Type of home" value={propertyType} onChangeText={setPropertyType} placeholder="Detached house" />
      <TextField label="Bedrooms" value={bedrooms} onChangeText={setBedrooms} keyboardType="number-pad" />
      <TextField label="Floor area (m²)" value={floorArea} onChangeText={setFloorArea} keyboardType="number-pad" />
      <Choices label="Owned or rented" options={TENURES} value={tenure} onChange={setTenure} optional />
      <TextField label="Moved in (dd/mm/yyyy)" value={since} onChangeText={setSince} keyboardType="numbers-and-punctuation" />
      <TextField label="Council tax band" value={councilTaxBand} onChangeText={setCouncilTaxBand} autoCapitalize="characters" maxLength={1} />
      <TextField label="Council" value={council} onChangeText={setCouncil} />
      <TextField label="Energy rating (A to G)" value={energyRating} onChangeText={setEnergyRating} autoCapitalize="characters" maxLength={1} />
      <TextField label="Energy score (1 to 100)" value={energyScore} onChangeText={setEnergyScore} keyboardType="number-pad" />
      <TextField
        label="Energy certificate valid until (dd/mm/yyyy)"
        value={energyValidUntil}
        onChangeText={setEnergyValidUntil}
        keyboardType="numbers-and-punctuation"
      />
      <TextField label="Heating" value={heating} onChangeText={setHeating} placeholder="Gas boiler, Worcester Greenstar 30i" />

      <SectionLabel>Where things are</SectionLabel>
      <TextField label="Stopcock" value={stopcock} onChangeText={setStopcock} placeholder="Under the kitchen sink" />
      <TextField label="Fuse box" value={fuseBox} onChangeText={setFuseBox} />
      <TextField label="Gas meter" value={gasMeter} onChangeText={setGasMeter} />
      <TextField label="Electricity meter" value={electricityMeter} onChangeText={setElectricityMeter} />
      <TextField label="Spare key" value={spareKey} onChangeText={setSpareKey} />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -8, fontSize: 13, color: hestia.colors.muted },
});
