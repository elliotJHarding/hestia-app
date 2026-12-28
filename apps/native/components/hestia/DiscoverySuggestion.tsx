import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import {
  isDiscoveryRunning,
  useDiscoveryStatus,
  useHouseholdStatus,
  useStartDiscovery,
  type DiscoveryStep,
} from '@meals_client/core';
import { CheckIcon, ChevronIcon, FlameMark } from './icons';
import { HText } from './Text';
import { hestia } from '../../theme/hestia';

/**
 * The discovery card on Home. With no agent, nothing in Hestia can think, so the card first asks for one. Then Hestia fills the household's areas from the member's inbox, one area at a time.
 * It offers a discovery until the member starts one, shows each area's progress while the run works, and offers
 * to try again when an area could not finish. Returns null when there is nothing to show.
 */
export function useDiscoverySuggestion(): JSX.Element | null {
  const status = useDiscoveryStatus();
  const agentReady = useHouseholdStatus().data?.agentReady !== false;
  if (!agentReady) {
    return <ConnectAgentCard />;
  }
  if (!status.data) {
    return null;
  }
  const { inboxConnected, steps } = status.data;
  if (steps.length === 0) {
    return <OfferCard inboxConnected={inboxConnected} />;
  }
  if (isDiscoveryRunning(status.data)) {
    return <ProgressCard steps={steps} />;
  }
  const failed = steps.filter((step) => step.status === 'FAILED');
  return failed.length > 0 ? <RetryCard failed={failed} /> : null;
}

function ConnectAgentCard() {
  const router = useRouter();
  return (
    <Card title="Connect your agent">
      <HText style={styles.text}>Hestia needs an AI agent to chat and fill in your areas.</HText>
      <ActionButton label="Connect" onPress={() => router.push('/agent')} />
    </Card>
  );
}

function OfferCard({ inboxConnected }: { inboxConnected: boolean }) {
  const router = useRouter();
  return (
    <Card title="Fill in your areas">
      <HText style={styles.text}>
        {inboxConnected
          ? 'Hestia can look through the last 13 months of your inbox and fill in your areas, one at a time.'
          : 'Connect your inbox, and Hestia can fill in your areas from it.'}
      </HText>
      {inboxConnected ? (
        <StartButton label="Look through my inbox" />
      ) : (
        <>
          <ActionButton label="Connect your inbox" onPress={() => router.push('/household/inbox')} />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new' } })}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <HText style={styles.linkLabel}>Or tell Hestia about your home</HText>
          </Pressable>
        </>
      )}
    </Card>
  );
}

function ProgressCard({ steps }: { steps: DiscoveryStep[] }) {
  return (
    <Card title="Hestia is filling your areas">
      <View accessibilityRole="list">
        {steps.map((step) => (
          <StepRow key={step.area} step={step} />
        ))}
      </View>
      <HText style={styles.note}>One area at a time, so your own chats keep working.</HText>
    </Card>
  );
}

function RetryCard({ failed }: { failed: DiscoveryStep[] }) {
  const names = failed.map((step) => step.name).join(', ');
  return (
    <Card title={`Hestia could not finish ${names}`}>
      <HText style={styles.text}>Try again, and Hestia looks through your inbox for every area once more.</HText>
      <StartButton label="Try again" />
    </Card>
  );
}

const STEP_LABEL: Record<DiscoveryStep['status'], string> = {
  WAITING: 'Waiting',
  WORKING: 'Looking',
  DONE: 'Done',
  FAILED: 'Could not finish',
};

/** One area of the run. A step that started opens its chat, where Hestia's summary arrives. */
function StepRow({ step }: { step: DiscoveryStep }) {
  const router = useRouter();
  const { conversationId } = step;
  const content = (
    <>
      <View style={styles.stepMark}>
        {step.status === 'DONE' ? <CheckIcon size={14} color={hestia.colors.ok} /> : null}
        {step.status === 'WORKING' ? <ActivityIndicator size="small" color={hestia.colors.ember} /> : null}
      </View>
      <HText style={styles.stepName}>{step.name}</HText>
      <HText style={[styles.stepState, step.status === 'FAILED' && styles.failed]}>{STEP_LABEL[step.status]}</HText>
      {conversationId ? <ChevronIcon size={14} /> : null}
    </>
  );
  if (!conversationId) {
    return <View style={styles.step}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${step.name}, ${STEP_LABEL[step.status]}. Open the chat.`}
      onPress={() => router.push({ pathname: '/chat/[id]', params: { id: conversationId } })}
      style={({ pressed }) => [styles.step, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

function StartButton({ label }: { label: string }) {
  const start = useStartDiscovery();
  return (
    <>
      {start.isError && <HText style={styles.error}>Hestia could not start. Try again.</HText>}
      <ActionButton label={label} busy={start.isPending} onPress={() => start.mutate()} />
    </>
  );
}

function ActionButton({ label, busy = false, onPress }: { label: string; busy?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      {busy ? <ActivityIndicator color={hestia.colors.surface} /> : <HText style={styles.actionLabel}>{label}</HText>}
    </Pressable>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <FlameMark size={14} />
        <HText style={styles.title}>{title}</HText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    backgroundColor: hestia.colors.emberWash,
    borderWidth: 1,
    borderColor: hestia.colors.emberRule,
    borderRadius: hestia.radius.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flexShrink: 1, fontFamily: hestia.fonts.semiBold, fontSize: 15, color: hestia.colors.emberInk },
  text: { fontSize: 14, lineHeight: 20, color: hestia.colors.inkSoft },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  error: { fontSize: 13, color: hestia.colors.emberDeep },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
  stepMark: { width: 18, alignItems: 'center' },
  stepName: { flex: 1, fontSize: 14, color: hestia.colors.ink },
  stepState: { fontSize: 13, color: hestia.colors.muted },
  failed: { color: hestia.colors.emberDeep },
  action: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.ember,
  },
  actionLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  link: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' },
  linkLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  pressed: { opacity: 0.7 },
});
