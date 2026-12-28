import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  useAgentConnection,
  useAgentKeys,
  useCheckAgent,
  useDisconnectAgent,
  useSaveAgentAddress,
  useStartAgentPairing,
  type AgentCheck,
  type AgentCheckResult,
  type AgentKeys,
} from '@meals_client/core';
import { PASS_ON_LABEL, passOn } from '../../platform/passOn';
import { Card } from '../hestia/Row';
import { HText } from '../hestia/Text';
import { CheckIcon } from '../hestia/icons';
import { messageOf } from '../profile/messageOf';
import { Button, LoadingState, Screen, TextField } from '../ui';
import { hestia } from '../../theme/hestia';
import { DisconnectAgent } from './DisconnectAgent';
import { StepError, StepScreen, TextButton } from './StepScreen';

interface AgentStepProps {
  /** The member is done here, with an agent or without. */
  onNext: () => void;
  skipLabel?: string;
  doneLabel?: string;
  /** Offers new tests and new keys for an agent that works, and the way to let any agent go. */
  manage?: boolean;
}

/**
 * Connects the member's own agent. They pass a message on to it, it sets itself up somewhere else, and the tests show
 * here as they pass. Someone who prefers to do it by hand gets the keys, and types the agent's address.
 */
export function AgentStep({ onNext, skipLabel = 'Skip', doneLabel = 'Next', manage = false }: AgentStepProps) {
  const { data: agent } = useAgentConnection();
  const pairing = useStartAgentPairing();
  const keys = useAgentKeys();
  const checkAgain = useCheckAgent();
  const disconnect = useDisconnectAgent();
  const [notCopied, setNotCopied] = useState(false);

  // The message needs a code, which the server shows once. A screen that opens while the agent still works with an
  // earlier code must not make a new one: that would end the earlier one.
  const { mutate: startPairing } = pairing;
  const asked = useRef(false);
  const nothingYet = agent?.state === 'NONE';
  useEffect(() => {
    if (!nothingYet || asked.current) return;
    asked.current = true;
    startPairing();
  }, [nothingYet, startPairing]);

  const startAgain = () => {
    keys.reset();
    setNotCopied(false);
    startPairing();
  };

  // The member leaves this screen, so it must not make a code for the next agent.
  const onDisconnect = () => {
    asked.current = true;
    disconnect.mutate(undefined, { onSuccess: onNext });
  };

  const onPassOn = async (message: string) => {
    try {
      await passOn(message);
      setNotCopied(false);
    } catch {
      setNotCopied(true);
    }
  };

  if (!agent) {
    return <Screen><LoadingState /></Screen>;
  }

  const error = [pairing, keys, checkAgain, disconnect].find((one) => one.isError)?.error;
  const errorText = error ? messageOf(error, 'That didn’t work. Please try again.') : null;

  const letGo = manage ? <DisconnectAgent onDisconnect={onDisconnect} pending={disconnect.isPending} /> : null;

  if (agent.state === 'CONNECTED') {
    return (
      <StepScreen
        title="Agent connected"
        actions={
          <>
            <Button label={doneLabel} onPress={onNext} />
            {manage ? <TextButton label="Test again" onPress={() => checkAgain.mutate()} disabled={checkAgain.isPending} /> : null}
            {manage ? <TextButton label="Create new keys" onPress={startAgain} disabled={pairing.isPending} /> : null}
            {letGo}
          </>
        }
      >
        <Checks checks={agent.checks} />
        <StepError>{errorText}</StepError>
        <HText style={styles.note}>
          Hestia can’t check your agent’s own permissions. Limit its Hestia chats to Hestia’s tools.
        </HText>
      </StepScreen>
    );
  }

  if (agent.state === 'CHECKING') {
    return (
      <StepScreen title="Testing connection" intro="This may take a few minutes." onSkip={onNext} skipLabel={skipLabel} actions={letGo}>
        <Checks checks={agent.checks} />
      </StepScreen>
    );
  }

  if (agent.state === 'FAILED') {
    return (
      <StepScreen
        title="Connection failed"
        intro={agent.problem ?? undefined}
        onSkip={onNext}
        skipLabel={skipLabel}
        actions={
          <>
            <Button label="Test again" onPress={() => checkAgain.mutate()} loading={checkAgain.isPending} />
            <TextButton label="Create new keys" onPress={startAgain} disabled={pairing.isPending} />
            {letGo}
          </>
        }
      >
        <Checks checks={agent.checks} />
        <AddressField initial={agent.address ?? ''} />
        <StepError>{errorText}</StepError>
      </StepScreen>
    );
  }

  if (agent.state === 'SETTING_UP') {
    return (
      <StepScreen
        title={keys.data ? 'Manual setup' : 'Waiting for your agent’s address'}
        intro={keys.data ? 'Copy these now. They won’t be shown again.' : 'Your agent should send this automatically. You can also enter it here.'}
        onSkip={onNext}
        skipLabel={skipLabel}
        actions={
          <>
            <TextButton label="Create new keys" onPress={startAgain} disabled={pairing.isPending} />
            {letGo}
          </>
        }
      >
        {keys.data ? <Keys keys={keys.data} setupUrl={pairing.data?.setupUrl} /> : null}
        <AddressField initial="" />
        <StepError>{errorText}</StepError>
      </StepScreen>
    );
  }

  const waiting = agent.state === 'WAITING';
  if (waiting && !pairing.data) {
    return (
      <StepScreen
        title="Waiting for your agent"
        intro="The pairing code is valid for one hour."
        onSkip={onNext}
        skipLabel={skipLabel}
        actions={
          <>
            <TextButton label="Create a new message" onPress={startAgain} disabled={pairing.isPending} />
            {letGo}
          </>
        }
      />
    );
  }

  // With no code that works, for example after an hour, the member makes a new one.
  const message = waiting ? pairing.data?.message : undefined;
  return (
    <StepScreen
      title="Connect your agent"
      intro="Hestia uses your own AI agent. Send it this message to set up the connection."
      onSkip={onNext}
      skipLabel={skipLabel}
      actions={
        message ? (
          <>
            <Button label={PASS_ON_LABEL} onPress={() => void onPassOn(message)} />
            <TextButton label="Set up manually" onPress={() => keys.mutate(pairing.data!.code)} disabled={keys.isPending} />
          </>
        ) : (
          <Button label="Create a new message" onPress={startAgain} loading={pairing.isPending} />
        )
      }
    >
      {message ? (
        <>
          <Card label="The message for your agent">
            <Fact>{message}</Fact>
          </Card>
          <View style={styles.waiting}>
            <ActivityIndicator size="small" color={hestia.colors.ember} />
            <HText style={styles.note}>Waiting for your agent…</HText>
          </View>
        </>
      ) : null}
      <StepError>{notCopied ? 'Couldn’t copy. Press and hold the message to copy it.' : errorText}</StepError>
    </StepScreen>
  );
}

const CHECK_LABEL: Record<AgentCheck, string> = {
  ADDRESS: 'Agent reachable',
  KEY: 'Access key required',
  CONTROL_PAGE: 'Control page not public',
  REPLY: 'Hestia tools working',
};

function Checks({ checks }: { checks: AgentCheckResult[] }) {
  return (
    <Card label="Connection tests">
      {checks.map(({ check, state }) => (
        <View
          key={check}
          accessible
          accessibilityLabel={`${CHECK_LABEL[check]}: ${state.toLowerCase()}`}
          style={[styles.fact, styles.check]}
        >
          <View style={styles.mark}>
            {state === 'PASSED' ? <CheckIcon size={16} color={hestia.colors.ok} /> : null}
            {state === 'RUNNING' ? <ActivityIndicator size="small" color={hestia.colors.ember} /> : null}
            {state === 'FAILED' ? <HText style={styles.cross}>✕</HText> : null}
          </View>
          <HText style={[styles.checkLabel, state === 'WAITING' && styles.later, state === 'FAILED' && styles.failed]}>
            {CHECK_LABEL[check]}
          </HText>
        </View>
      ))}
    </Card>
  );
}

function Keys({ keys, setupUrl }: { keys: AgentKeys; setupUrl?: string }) {
  return (
    <Card label="Keys for your agent">
      <Fact name="Tools URL">{keys.toolsUrl}</Fact>
      <Fact name="Tools token">{keys.toolsToken}</Fact>
      <Fact name="Hestia access key">{keys.hestiaKey}</Fact>
      {setupUrl ? <Fact name="Instructions">{setupUrl}</Fact> : null}
    </Card>
  );
}

function Fact({ name, children }: { name?: string; children: string }) {
  return (
    <View style={styles.fact}>
      {name ? <HText style={styles.name}>{name}</HText> : null}
      <HText selectable style={styles.value}>{children}</HText>
    </View>
  );
}

function AddressField({ initial }: { initial: string }) {
  const save = useSaveAgentAddress();
  const [address, setAddress] = useState(initial);
  return (
    <View style={styles.address}>
      <TextField
        label="Agent address"
        placeholder="https://my-agent.example.com/a2a/v1"
        value={address}
        onChangeText={setAddress}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Button
        label="Test connection"
        variant="secondary"
        onPress={() => save.mutate(address.trim())}
        loading={save.isPending}
        disabled={address.trim() === ''}
      />
      <StepError>{save.isError ? messageOf(save.error, 'That didn’t save. Please try again.') : null}</StepError>
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { paddingVertical: 11, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft, gap: 2 },
  name: { fontSize: 12, lineHeight: 16, color: hestia.colors.muted },
  value: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
  check: { flexDirection: 'row', alignItems: 'center', gap: hestia.spacing.sm, minHeight: 48 },
  checkLabel: { flex: 1, fontSize: 15, color: hestia.colors.ink },
  mark: { width: 20, alignItems: 'center' },
  cross: { fontSize: 15, color: hestia.colors.problem },
  later: { color: hestia.colors.muted },
  failed: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.problem },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: hestia.spacing.sm },
  note: { flexShrink: 1, fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  address: { gap: hestia.spacing.sm },
});
