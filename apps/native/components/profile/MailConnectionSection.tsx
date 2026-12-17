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
import { AppText, Button, Card } from '../ui';
import { SectionLabel } from '../hestia/Text';

const RECENT_ACCESS = 10;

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
    <View style={styles.section}>
      <View style={styles.head}>
        <SectionLabel>Email</SectionLabel>
        {connection ? (
          <View style={styles.status}>
            <View style={[styles.dot, { backgroundColor: connected ? hestia.colors.ok : hestia.colors.muted }]} />
            <AppText style={[styles.statusLabel, { color: connected ? hestia.colors.ok : hestia.colors.muted }]}>
              {connected ? 'Connected' : 'Not connected'}
            </AppText>
          </View>
        ) : null}
      </View>

      {connection && !connected ? (
        <View style={styles.block}>
          <AppText variant="caption">
            Let Hestia search your inbox when you ask, for example for a policy or a receipt. Hestia can only
            read mail. It cannot send or delete. You see each search and read here.
          </AppText>
          {canConnectMail ? (
            <Button label="Connect inbox" onPress={onConnect} loading={asking || connectMail.isPending} />
          ) : (
            <AppText variant="caption">Connect your inbox in the Hestia phone app.</AppText>
          )}
        </View>
      ) : null}

      {connected ? (
        <View style={styles.block}>
          <AppText variant="body">{connection.address}</AppText>
          <AccessLog entries={accessLog.slice(0, RECENT_ACCESS)} />
          {confirmDisconnect ? (
            <View style={styles.block}>
              <AppText variant="caption">
                This also disconnects your Google calendar, because Google ends the whole connection. You can
                reconnect the calendar afterwards.
              </AppText>
              <Button label="Disconnect inbox and calendar" onPress={onDisconnect} loading={disconnectMail.isPending} />
              <Button label="Keep connected" variant="secondary" onPress={() => setConfirmDisconnect(false)} />
            </View>
          ) : (
            <Button label="Disconnect inbox" variant="secondary" onPress={() => setConfirmDisconnect(true)} />
          )}
        </View>
      ) : null}

      {error ? (
        <AppText variant="caption" color="emberInk">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

function AccessLog({ entries }: { entries: MailAccess[] }) {
  if (entries.length === 0) {
    return <AppText variant="caption">Hestia has not searched or read your inbox yet.</AppText>;
  }
  return (
    <Card style={styles.log}>
      {entries.map((entry, index) => (
        <View key={`${entry.at}-${index}`} style={[styles.logRow, index > 0 && styles.logDivider]}>
          <AppText variant="caption" style={styles.logWhen}>
            {formatWhen(entry.at)}
          </AppText>
          <AppText variant="body" style={styles.logWhat} numberOfLines={2}>
            {describe(entry)}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

function describe(entry: MailAccess): string {
  if (entry.kind === 'READ') {
    return `Read "${entry.detail ?? 'a message'}"`;
  }
  const found = entry.resultCount === 1 ? '1 message' : `${entry.resultCount} messages`;
  return `Searched "${entry.detail ?? ''}": ${found}`;
}

function formatWhen(at: string): string {
  return new Date(at).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** The server gives a refused connection as a problem detail, for example "Connect the inbox of …". */
function messageOf(e: unknown, fallback: string): string {
  if (isAxiosError(e) && typeof e.response?.data?.detail === 'string') {
    return e.response.data.detail;
  }
  return fallback;
}

const styles = StyleSheet.create({
  section: { gap: hestia.spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  status: { flexDirection: 'row', alignItems: 'center', gap: hestia.spacing.xs },
  statusLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 13 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  block: { gap: hestia.spacing.sm },
  log: { paddingVertical: 0 },
  logRow: { paddingVertical: hestia.spacing.sm, gap: 2 },
  logDivider: { borderTopColor: hestia.colors.ruleSoft, borderTopWidth: 1 },
  logWhen: { color: hestia.colors.muted },
  logWhat: { fontSize: 14 },
});
