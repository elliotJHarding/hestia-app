import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useDrawHouseLook } from '@meals_client/core';
import { FormScreen } from '../../components/hestia/Form';
import { problemOf } from '../../components/hestia/problems';
import { HText } from '../../components/hestia/Text';
import { TextField } from '../../components/ui/TextField';
import { hestia } from '../../theme/hestia';

/** Dress the house up: the member says what for, and Hestia draws it in a chat. */
export default function DressHouseScreen() {
  const router = useRouter();
  const draw = useDrawHouseLook();
  const [look, setLook] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onDraw = async () => {
    if (!look.trim()) {
      setError('Say what to dress the house up for.');
      return;
    }
    setError(null);
    try {
      const { conversationId } = await draw.mutateAsync(look.trim());
      router.replace({ pathname: '/chat/[id]', params: { id: conversationId } });
    } catch (e) {
      setError(problemOf(e, 'Hestia could not start the drawing. Try again.'));
    }
  };

  return (
    <FormScreen
      backLabel="House"
      backHref="/house"
      title="Dress it up"
      onSave={onDraw}
      saveLabel="Draw it"
      saving={draw.isPending}
      error={error}
    >
      <TextField
        label="What for?"
        value={look}
        onChangeText={setLook}
        placeholder="Christmas, with snow on the roof"
        maxLength={200}
        autoFocus
      />
      <HText style={styles.note}>
        Hestia adds this to the drawing of your house. Your own drawing stays, and comes back afterwards.
      </HText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
});
