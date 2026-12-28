import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Button } from '../ui';
import { TextButton } from './StepScreen';

/** Lets the agent go, in two steps, because the whole household loses chat. */
export function DisconnectAgent({ onDisconnect, pending }: { onDisconnect: () => void; pending: boolean }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <TextButton label="Disconnect" onPress={() => setSure(true)} />;
  return (
    <View style={styles.confirm}>
      <HText style={styles.warning}>Chat will stop working for your whole household.</HText>
      <Button label="Disconnect agent" variant="secondary" onPress={onDisconnect} loading={pending} />
      <TextButton label="Cancel" onPress={() => setSure(false)} disabled={pending} />
    </View>
  );
}

const styles = StyleSheet.create({
  confirm: { gap: hestia.spacing.sm, paddingTop: hestia.spacing.md },
  warning: { textAlign: 'center' },
});
