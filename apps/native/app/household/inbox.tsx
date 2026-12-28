import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  useDisconnectMail,
  useMailAccessLog,
  useMailConnection,
  useMailTriages,
  useMailWatch,
  useSetMailWatch,
  type MailConnection,
} from '@meals_client/core';
import { DetailScreen } from '../../components/hestia/DetailScreen';
import { Card, Row } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import { RowButton, RowSwitch } from '../../components/household/controls';
import { MailActivity } from '../../components/household/MailActivity';
import { messageOf } from '../../components/profile/messageOf';
import { useConnectInbox } from '../../components/profile/useConnectInbox';
import { Button } from '../../components/ui';
import { canConnectGoogle } from '../../platform/googleAuth';
import { hestia } from '../../theme/hestia';

/** The member's inbox, in Gmail or in Outlook: connect it, choose whether Hestia watches it, and see what Hestia did there. */
export default function InboxScreen() {
  const { data: connection } = useMailConnection();
  const title = connection?.connected ? nameOf(connection) : 'Email';
  return (
    <DetailScreen title={title} home="/household">
      {connection ? connection.connected ? <ConnectedInbox connection={connection} /> : <ConnectInbox connection={connection} /> : null}
    </DetailScreen>
  );
}

const nameOf = ({ provider }: MailConnection) => (provider === 'OUTLOOK' ? 'Outlook' : 'Gmail');

function ConnectInbox({ connection }: { connection: MailConnection }) {
  const inbox = useConnectInbox();
  return (
    <>
      <HText style={styles.intro}>
        Hestia finds your bills, cars and insurance in your email. It can read, but never send or delete.
      </HText>
      {canConnectGoogle || connection.outlookOffered ? (
        <Card label="Email providers">
          {canConnectGoogle ? (
            <Row title="Gmail" action={<RowButton label="Connect" onPress={inbox.connectGmail} loading={inbox.connectingGmail} />} />
          ) : null}
          {connection.outlookOffered ? (
            <Row
              title="Outlook"
              detail="Outlook.com, Hotmail or Live"
              action={<RowButton label="Connect" onPress={inbox.connectOutlook} loading={inbox.connectingOutlook} />}
            />
          ) : null}
        </Card>
      ) : null}
      {canConnectGoogle ? null : <HText style={styles.intro}>To connect Gmail, use the Hestia phone app.</HText>}
      <ErrorText>{inbox.error}</ErrorText>
    </>
  );
}

function ConnectedInbox({ connection }: { connection: MailConnection }) {
  const { data: watch } = useMailWatch(true);
  const { data: triages = [] } = useMailTriages(true);
  const { data: accessLog = [] } = useMailAccessLog(true);
  const setWatch = useSetMailWatch();
  const inbox = useConnectInbox();

  const accessLost = watch?.accessLost === true;
  const outlook = connection.provider === 'OUTLOOK';
  const reconnect = outlook ? (
    <RowButton label="Reconnect" onPress={inbox.connectOutlook} loading={inbox.connectingOutlook} />
  ) : canConnectGoogle ? (
    <RowButton label="Reconnect" onPress={inbox.connectGmail} loading={inbox.connectingGmail} />
  ) : null;

  return (
    <>
      <Card label="Connection">
        <Row
          title={connection.address ?? nameOf(connection)}
          detail={accessLost ? 'Connection lost' : 'Connected. Hestia can’t send or delete.'}
          action={accessLost ? reconnect : null}
        />
        {watch ? (
          <Row
            title="Check new email automatically"
            detail={watch.on ? 'Updates your areas and to-dos. Skips promotions and social mail.' : 'Hestia only reads your email when you ask.'}
            action={
              <RowSwitch
                label="Check new email automatically"
                on={watch.on}
                onChange={(on) => setWatch.mutate(on)}
                disabled={setWatch.isPending}
              />
            }
          />
        ) : null}
      </Card>
      <ErrorText>
        {setWatch.isError ? messageOf(setWatch.error, 'Couldn’t change this. Please try again.') : inbox.error}
      </ErrorText>
      <MailActivity triages={triages} accessLog={accessLog} />
      <DisconnectInbox outlook={outlook} />
    </>
  );
}

/** For Gmail, disconnect ends the whole Google grant, so the calendar link ends too: Google cannot take back one scope. */
function DisconnectInbox({ outlook }: { outlook: boolean }) {
  const disconnect = useDisconnectMail();
  const [sure, setSure] = useState(false);
  if (!sure) return <Button label={`Disconnect ${outlook ? 'Outlook' : 'Gmail'}`} variant="secondary" onPress={() => setSure(true)} />;

  return (
    <View style={styles.confirm}>
      <HText style={styles.intro}>
        {outlook
          ? 'Hestia will delete its access to your inbox. To remove Hestia at Microsoft too, open your Microsoft account’s privacy page.'
          : 'Google will disconnect your calendar too. You can reconnect it afterwards.'}
      </HText>
      <Button
        label={outlook ? 'Disconnect Outlook' : 'Disconnect Gmail and calendar'}
        onPress={() => disconnect.mutate()}
        loading={disconnect.isPending}
      />
      <Button label="Keep connected" variant="secondary" onPress={() => setSure(false)} disabled={disconnect.isPending} />
      <ErrorText>
        {disconnect.isError ? messageOf(disconnect.error, 'Couldn’t disconnect your inbox. Please try again.') : null}
      </ErrorText>
    </View>
  );
}

function ErrorText({ children }: { children: string | null }) {
  return children ? <HText accessibilityLiveRegion="polite" style={styles.error}>{children}</HText> : null;
}

const styles = StyleSheet.create({
  intro: { lineHeight: 22, color: hestia.colors.inkSoft },
  confirm: { gap: hestia.spacing.md },
  error: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
});
