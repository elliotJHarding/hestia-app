import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isAxiosError } from 'axios';
import {
  useConnectMail,
  useDisconnectMail,
  useMailAccessLog,
  useMailConnection,
  type MailAccess,
} from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { canConnectMail, requestMailAuthCode, SignInCancelledError } from '../../platform/googleAuth';
import { AppText } from '../ui';
import { RowAction, SettingsBlock, SettingsRow, SettingsSection } from './SettingsList';

const RECENT_ACCESS = 10;
const COLLAPSED_ACCESS = 3;

/**
 * The member's inbox: connect it so the agent can search and read it, see each search and read,
 * and disconnect it. Disconnect ends the whole Google grant, so the calendar link ends too:
 * Google cannot take back one scope. The member confirms that in a second step.
 */
export function MailConnectionSection() {
  const { data: connection } = useMailConnection();
  const connected = connection?.connected === true;
  const { data: accessLog = [] } = useMailAccessLog(connected);
  const connectMail = useConnectMail();
  const disconnectMail = useDisconnectMail();

  const [asking, setAsking] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onConnect = async () => {
    setError(null);
    setAsking(true);
    try {
      const authCode = await requestMailAuthCode();
      await connectMail.mutateAsync(authCode);
    } catch (e) {
      if (!(e instanceof SignInCancelledError)) {
        setError(messageOf(e, 'Could not connect your inbox. Please try again.'));
      }
    } finally {
      setAsking(false);
    }
  };

  const onDisconnect = async () => {
    setError(null);
    try {
      await disconnectMail.mutateAsync();
      setConfirmDisconnect(false);
    } catch (e) {
      setError(messageOf(e, 'Could not disconnect your inbox. Please try again.'));
    }
  };

  return (
    <>
      <SettingsSection label="Email" hint={error ?? (connected ? undefined : CONNECT_HINT)}>
        <SettingsRow
          title="Gmail"
          detail={connected ? connection.address ?? undefined : connection ? 'Not connected' : undefined}
          trailing={
            connected ? (
              confirmDisconnect ? null : (
                <RowAction label="Disconnect" variant="text" onPress={() => setConfirmDisconnect(true)} />
              )
            ) : connection && canConnectMail ? (
              <RowAction label="Connect" onPress={onConnect} loading={asking || connectMail.isPending} />
            ) : null
          }
        />
        {connected && confirmDisconnect ? (
          <SettingsBlock>
            <AppText variant="caption">
              Google ends the whole connection, so your calendar disconnects too. You can reconnect the
              calendar afterwards.
            </AppText>
            <View style={styles.confirmButtons}>
              <RowAction label="Keep connected" variant="text" onPress={() => setConfirmDisconnect(false)} />
              <RowAction
                label="Disconnect both"
                variant="ember"
                onPress={onDisconnect}
                loading={disconnectMail.isPending}
              />
            </View>
          </SettingsBlock>
        ) : null}
      </SettingsSection>

      {connected ? <AccessLog entries={accessLog.slice(0, RECENT_ACCESS)} /> : null}
    </>
  );
}

const CONNECT_HINT = canConnectMail
  ? 'Hestia searches your inbox when you ask, for example for a policy or a receipt. It can only read: it cannot send or delete. You see each search and read here.'
  : 'Connect your inbox in the Hestia phone app.';

/** The newest searches and reads; See all opens the rest of the recent ones. */
function AccessLog({ entries }: { entries: MailAccess[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? entries : entries.slice(0, COLLAPSED_ACCESS);
  return (
    <SettingsSection
      label="Mail access"
      action={
        entries.length > COLLAPSED_ACCESS ? (
          <RowAction label={all ? 'Show less' : 'See all'} variant="ember" onPress={() => setAll(!all)} />
        ) : null
      }
    >
      {entries.length === 0 ? (
        <SettingsBlock>
          <AppText variant="caption">Hestia has not searched or read your inbox yet.</AppText>
        </SettingsBlock>
      ) : (
        shown.map((entry, index) => (
          <View key={`${entry.at}-${index}`} style={styles.logRow}>
            <AppText variant="caption" style={styles.logWhen}>
              {formatWhen(entry.at)}
            </AppText>
            <AppText variant="caption" color="ink" style={styles.logWhat} numberOfLines={2}>
              {describe(entry)}
            </AppText>
          </View>
        ))
      )}
    </SettingsSection>
  );
}

function describe(entry: MailAccess): string {
  if (entry.kind === 'READ') {
    return `Read "${entry.detail ?? 'a message'}"`;
  }
  const found = entry.resultCount === 1 ? '1 message' : `${entry.resultCount} messages`;
  return `Searched "${entry.detail ?? ''}": ${found}`;
}

/** The time for today, else the day: the log is short, so the column stays narrow. */
function formatWhen(at: string): string {
  const when = new Date(at);
  const today = when.toDateString() === new Date().toDateString();
  return today
    ? when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** The server gives a refused connection as a problem detail, for example "Connect the inbox of …". */
function messageOf(e: unknown, fallback: string): string {
  if (isAxiosError(e) && typeof e.response?.data?.detail === 'string') {
    return e.response.data.detail;
  }
  return fallback;
}

const styles = StyleSheet.create({
  confirmButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: hestia.spacing.sm },
  logRow: { flexDirection: 'row', gap: hestia.spacing.md, paddingHorizontal: 14, paddingVertical: 10 },
  logWhen: { width: 48 },
  logWhat: { flex: 1 },
});
