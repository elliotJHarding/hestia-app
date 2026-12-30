import { useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { Button } from '../../components/ui';
import { TextField } from '../../components/ui/TextField';
import { useForgetSite, useSavedSites, type SavedSite } from '../../platform/siteVault';
import { useForgetRunner, usePairWithRunner, useRunnerPairing } from '../../platform/runnerPairing';
import { hestia } from '../../theme/hestia';

/** Pairs this phone with Hestia's browser, and shows which websites the phone keeps for it. */
export default function BrowserScreen() {
  const { data: pairing } = useRunnerPairing();
  return (
    <DetailScreen title="Hestia’s browser" home="/household">
      <HText style={styles.intro}>
        Hestia can do todos on websites. When it needs you to sign in or pay, it asks on this phone. Only this phone and Hestia’s browser can see what you enter.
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
      <SavedSites />
      <Button label="Unpair this phone" variant="secondary" onPress={() => forget.mutate()} loading={forget.isPending} />
    </>
  );
}

const savedPart = ({ hasLogin, hasSession }: SavedSite) =>
  hasLogin && hasSession ? 'Login saved, and stays signed in' : hasLogin ? 'Login saved' : 'Stays signed in';

/** The websites that the member gave Hestia. A job on one of them needs one touch, or none. */
function SavedSites() {
  const { data: sites } = useSavedSites();
  const forget = useForgetSite();
  if (!sites?.length) return null;
  return (
    <>
      <Card label="Saved sites">
        {sites.map((saved) => (
          <Row
            key={saved.site} title={saved.site} detail={savedPart(saved)}
            action={(
              <Pressable
                accessibilityRole="button" accessibilityLabel={`Forget this site, ${saved.site}`} hitSlop={10}
                disabled={forget.isPending} onPress={() => forget.mutate(saved.site)}
              >
                <HText style={styles.forget}>Forget this site</HText>
              </Pressable>
            )}
          />
        ))}
      </Card>
      <HText style={styles.quiet}>Saved on this phone only. Your logins need your fingerprint.</HText>
      {forget.isError ? <HText accessibilityLiveRegion="polite" style={styles.error}>That didn’t work. Please try again.</HText> : null}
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
  forget: { fontFamily: hestia.fonts.semiBold, fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  camera: { height: 320, overflow: 'hidden', borderRadius: hestia.radius.card },
  fill: { flex: 1 },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
