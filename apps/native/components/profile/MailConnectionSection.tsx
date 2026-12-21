import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isAxiosError } from 'axios';
import {
  useConnectMail,
  useDisconnectMail,
  useMailAccessLog,
  useMailConnection,
  useMailTriages,
  useMailWatch,
  useSetMailWatch,
  type MailAccess,
  type MailTriage,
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
  const { data: watch } = useMailWatch(connected);
  const { data: triages = [] } = useMailTriages(connected);
  const accessLost = watch?.accessLost === true;
  const setWatch = useSetMailWatch();
  const connectMail = useConnectMail();
  const disconnectMail = useDisconnectMail();

  const [asking, setAsking] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onConnect = async () => {
    setError(null);
    setAsking(true);
    try {
      await connectMail.mutateAsync(await requestMailAuthCode());
    } catch (e) {
      if (!(e instanceof SignInCancelledError)) {
        setError(messageOf(e, 'Could not connect your inbox. Please try again.'));
      }
    } finally {
      setAsking(false);
    }
  };

  const onSetWatch = async (on: boolean) => {
    setError(null);
    try {
      await setWatch.mutateAsync(on);
    } catch (e) {
      setError(messageOf(e, 'Could not change this. Please try again.'));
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
          detail={
            accessLost
              ? 'Google ended the connection. Connect your inbox again.'
              : connected
                ? connection.address ?? undefined
                : connection
                  ? 'Not connected'
                  : undefined
          }
          trailing={
            connected && !(accessLost && canConnectMail) ? (
              confirmDisconnect ? null : (
                <RowAction label="Disconnect" variant="text" onPress={() => setConfirmDisconnect(true)} />
              )
            ) : connection && canConnectMail ? (
              <RowAction label="Connect" onPress={onConnect} loading={asking || connectMail.isPending} />
            ) : null
          }
        />
        {connected && watch ? (
          <SettingsRow
            title="Watch for new mail"
            detail={
              watch.on
                ? 'Hestia looks at new mail by itself, and updates your areas and todos. It skips promotions and social mail.'
                : 'Hestia reads your mail only when you ask.'
            }
            trailing={
              <RowAction
                label={watch.on ? 'Turn off' : 'Turn on'}
                variant={watch.on ? 'text' : 'outline'}
                onPress={() => onSetWatch(!watch.on)}
                loading={setWatch.isPending}
              />
            }
          />
        ) : null}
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

      {connected && (watch?.on || triages.length > 0) ? <MailChecks triages={triages.slice(0, RECENT_ACCESS)} /> : null}
      {connected ? <AccessLog entries={accessLog.slice(0, RECENT_ACCESS)} /> : null}
    </>
  );
}

const CONNECT_HINT = canConnectMail
  ? 'Hestia searches your inbox when you ask, for example for a policy or a receipt. You can also let it watch for new mail. It can only read: it cannot send or delete. You see each search and read here.'
  : 'Connect your inbox in the Hestia phone app.';

/** What Hestia did with new mail by itself. */
function MailChecks({ triages }: { triages: MailTriage[] }) {
  return (
    <RecentLog
      label="New mail"
      empty="No new mail to look at yet."
      entries={triages.map((triage) => ({ at: triage.at, text: outcomeOf(triage) }))}
    />
  );
}

function outcomeOf({ mailCount, status, summary }: MailTriage): string {
  const mail = mailCount === 1 ? '1 message' : `${mailCount} messages`;
  switch (status) {
    case 'DONE':
      return `${mail}: ${summary ?? 'Nothing to do.'}`;
    case 'FAILED':
      return `${mail}: Hestia could not go through this mail.`;
    case 'RETRY':
      return `${mail}: Hestia will try again soon.`;
    case 'RUNNING':
      return `${mail}: Hestia is looking now.`;
  }
}

/** The searches and reads of the inbox. */
function AccessLog({ entries }: { entries: MailAccess[] }) {
  return (
    <RecentLog
      label="Mail access"
      empty="Hestia has not searched or read your inbox yet."
      entries={entries.map((entry) => ({ at: entry.at, text: describe(entry) }))}
    />
  );
}

/** The newest entries of a log; See all opens the rest of the recent ones. */
function RecentLog({ label, empty, entries }: { label: string; empty: string; entries: { at: string; text: string }[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? entries : entries.slice(0, COLLAPSED_ACCESS);
  return (
    <SettingsSection
      label={label}
      action={
        entries.length > COLLAPSED_ACCESS ? (
          <RowAction label={all ? 'Show less' : 'See all'} variant="ember" onPress={() => setAll(!all)} />
        ) : null
      }
    >
      {entries.length === 0 ? (
        <SettingsBlock>
          <AppText variant="caption">{empty}</AppText>
        </SettingsBlock>
      ) : (
        shown.map((entry, index) => (
          <View key={`${entry.at}-${index}`} style={styles.logRow}>
            <AppText variant="caption" style={styles.logWhen}>
              {formatWhen(entry.at)}
            </AppText>
            <AppText variant="caption" color="ink" style={styles.logWhat} numberOfLines={all ? undefined : 2}>
              {entry.text}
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
