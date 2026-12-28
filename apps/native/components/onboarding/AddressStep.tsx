import { useState } from 'react';
import { useSaveHouse, type HouseInput } from '@meals_client/core';
import { messageOf } from '../profile/messageOf';
import { Button, TextField } from '../ui';
import { StepError, StepScreen } from './StepScreen';

const NOTHING_KNOWN: HouseInput = {
  address: null, postcode: null, propertyType: null, bedrooms: null, floorAreaM2: null, tenure: null, since: null,
  councilTaxBand: null, council: null, energyRating: null, energyScore: null, energyValidUntil: null, heating: null,
  stopcock: null, fuseBox: null, gasMeter: null, electricityMeter: null, spareKey: null, notes: null,
};

export function AddressStep({ onNext }: { onNext: () => void }) {
  const saveHouse = useSaveHouse();
  const [address, setAddress] = useState('');
  const [postcode, setPostcode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSave = async () => {
    setError(null);
    try {
      await saveHouse.mutateAsync({
        ...NOTHING_KNOWN,
        address: address.trim(),
        postcode: postcode.trim().toUpperCase() || null,
      });
      onNext();
    } catch (e) {
      setError(messageOf(e, 'That didn’t save. Please try again.'));
    }
  };

  return (
    <StepScreen
      title="Where do you live?"
      onSkip={onNext}
      actions={<Button label="Next" onPress={onSave} loading={saveHouse.isPending} disabled={address.trim() === ''} />}
    >
      <TextField label="Address" value={address} onChangeText={setAddress} autoComplete="street-address" />
      <TextField label="Postcode" value={postcode} onChangeText={setPostcode} autoCapitalize="characters" autoComplete="postal-code" />
      <StepError>{error}</StepError>
    </StepScreen>
  );
}
