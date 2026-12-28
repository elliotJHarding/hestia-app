import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useHouseholdStatus, useMailConnection } from '@meals_client/core';
import { canConnectGoogle } from '../../platform/googleAuth';
import { Card } from '../hestia/Row';
import { HText } from '../hestia/Text';
import { useConnectInbox } from '../profile/useConnectInbox';
import { Button } from '../ui';
import { hestia } from '../../theme/hestia';
import { StepError, StepScreen, TextButton } from './StepScreen';

/** The inbox, with the plain truth about who can see what. The step ends by itself when the inbox is connected. */
export function InboxStep({ onNext }: { onNext: () => void }) {
  const { data: connection } = useMailConnection();
  const { data: household } = useHouseholdStatus();
  const inbox = useConnectInbox();
  const busy = inbox.connectingGmail || inbox.connectingOutlook;

  return (
    <StepScreen
      title="Connect your email"
      intro="Hestia finds your bills, cars and insurance in there, so you don’t have to type them in."
      onSkip={onNext}
      actions={
        <>
          {canConnectGoogle ? (
            <Button label={gmailLabel(household?.email)} onPress={inbox.connectGmail} loading={inbox.connectingGmail} disabled={busy} />
          ) : null}
          {connection?.outlookOffered ? (
            <TextButton label={canConnectGoogle ? 'Use Outlook instead' : 'Connect Outlook'} onPress={inbox.connectOutlook} disabled={busy} />
          ) : null}
        </>
      }
    >
      <Card label="Your privacy">
        <Promise>It can read, but never send or delete.</Promise>
        <Promise>Your agent reads your email, so its AI provider sees the text.</Promise>
        {household?.operator ? null : (
          <Promise>{`${household?.runBy ?? 'The person who set this up'} runs the server, so could technically see your data, but won’t look.`}</Promise>
        )}
      </Card>
      {canConnectGoogle ? (
        <HText style={styles.warning}>
          Google may say it hasn’t verified this app. That’s expected: tap Advanced, then carry on.
        </HText>
      ) : null}
      <StepError>{inbox.error}</StepError>
    </StepScreen>
  );
}

/** Names the inbox when it is surely the member's Gmail: a Google account can have another address. */
const gmailLabel = (email?: string) => (email && /@(gmail|googlemail)\.com$/i.test(email) ? `Connect ${email}` : 'Connect Gmail');

function Promise({ children }: { children: ReactNode }) {
  return (
    <View style={styles.fact}>
      <HText style={styles.factText}>{children}</HText>
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { paddingVertical: 11, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  factText: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
  warning: { fontSize: 13, lineHeight: 19, color: hestia.colors.muted },
});
