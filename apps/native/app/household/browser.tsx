import { useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Platform, StyleSheet, View } from 'react-native';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { Button } from '../../components/ui';
import { TextField } from '../../components/ui/TextField';
import { useForgetRunner, usePairWithRunner, useRunnerPairing } from '../../platform/runnerPairing';
import { hestia } from '../../theme/hestia';

/** Pairs this phone with Hestia's browser, so that the member can take over a page to sign in or to pay. */
export default function BrowserScreen() {
  const { data: pairing } = useRunnerPairing();
  return (
    <DetailScreen title="Hestia’s browser" home="/household">
      <HText style={styles.intro}>
        Hestia can do todos on websites. When it’s time to sign in or pay, you take over the page here. Only this phone and Hestia’s browser can see it.
      </HText>
      {Platform.OS === 'web' ? <HText style={styles.intro}>To pair a phone, use the Hestia phone app.</HText> : null}
      {Platform.OS === 'web' || pairing === undefined ? null : pairing ? <Paired /> : <PairThisPhone />}
    </DetailScreen>
  );
}

function Paired() {
  const forget = useForgetRunner();
  return (
    <>
      <Card label="Pairing"><Row title="This phone is paired" /></Card>
      <Button label="Unpair this phone" variant="secondary" onPress={() => forget.mutate()} loading={forget.isPending} />
    </>
  );
}

function PairThisPhone() {
  const pair = usePairWithRunner();
  const [permission, askPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState('');

  const scan = async () => setScanning(permission?.granted || (await askPermission()).granted);
  const onScanned = (link: string) => {
    setScanning(false);
    pair.mutate(link);
  };

  return (
    <>
      {scanning ? (
        <View style={styles.camera}>
          <CameraView
            style={styles.fill}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => onScanned(data)}
          />
        </View>
      ) : (
        <Button label="Scan the pairing code" onPress={scan} loading={pair.isPending} />
      )}
      <TextField label="Or paste the code" value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} secureTextEntry />
      <Button label="Pair" variant="secondary" onPress={() => pair.mutate(code)} disabled={!code.trim() || pair.isPending} />
      {pair.isError ? <HText accessibilityLiveRegion="polite" style={styles.error}>That isn’t a pairing code. Please try again.</HText> : null}
    </>
  );
}

const styles = StyleSheet.create({
  intro: { lineHeight: 22, color: hestia.colors.inkSoft },
  camera: { height: 320, overflow: 'hidden', borderRadius: hestia.radius.card },
  fill: { flex: 1 },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
