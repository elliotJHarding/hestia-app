import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import type { MemberAnswer, Turn } from '@meals_client/live';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Thinking } from '../hestia/Thinking';
import { LOGIN_FIELDS, SiteForm } from '../live/SiteForm';
import { Button } from '../ui/Button';
import { Link } from './JobProposal';

/** A site can be slow. After this, the member can answer again. */
const ANSWER_TAKES_MS = 40_000;
const CODE_FIELD = [{ name: 'value', label: 'Code', type: 'text', autocomplete: 'one-time-code' }];
const WAITING = { sign_in: 'Signing in', code: 'Entering the code', approve: 'Pressing the button' } as const;

const siteOf = (turn: Turn) => new URL(turn.origin).host.replace(/^www\./, '');

/** What Hestia needs from the member now. They answer here, and open the page only to pay or when a site needs a person. */
export function JobAsk({ jobId, turn, answer }: { jobId: string; turn: Turn; answer: (message: MemberAnswer) => void }) {
  const router = useRouter();
  const [isSent, setIsSent] = useState(false);
  useEffect(() => {
    if (!isSent) return;
    const timer = setTimeout(() => setIsSent(false), ANSWER_TAKES_MS);
    return () => clearTimeout(timer);
  }, [isSent]);
  const send = (message: MemberAnswer) => {
    answer(message);
    setIsSent(true);
  };
  const openPage = () => router.push({ pathname: '/todos/live', params: { id: jobId } });

  if (isSent && turn.kind) return <Thinking steps={[]} activity={WAITING[turn.kind]} />;
  return (
    <View style={styles.ask}>
      <HText accessibilityLiveRegion="polite" style={styles.reason}>{turn.reason}</HText>
      {turn.kind === 'sign_in' ? (
        <SiteForm
          origin={turn.origin} fields={LOGIN_FIELDS} submitLabel={`Sign in to ${siteOf(turn)}`}
          onSubmit={({ username, password }) => send({ type: 'sign_in', username, password })} />
      ) : null}
      {turn.kind === 'code' ? (
        <SiteForm origin={turn.origin} fields={CODE_FIELD} submitLabel="Send the code" onSubmit={({ value }) => send({ type: 'code', value })} />
      ) : null}
      {turn.kind === 'approve' ? <Approval turn={turn} onApprove={() => send({ type: 'approve' })} /> : null}
      {turn.kind ? <Link label="Do it on the page instead" onPress={openPage} /> : <Button label={turn.pays ? `Pay on ${siteOf(turn)}` : `Open ${siteOf(turn)}`} onPress={openPage} />}
    </View>
  );
}

function Approval({ turn, onApprove }: { turn: Turn; onApprove: () => void }) {
  return (
    <>
      <View style={styles.facts}>
        {[{ label: 'Site', value: siteOf(turn) }, ...(turn.facts ?? [])].map(({ label, value }) => (
          <View key={label} style={styles.fact}>
            <HText style={styles.label}>{label}</HText>
            <HText selectable style={styles.value}>{value}</HText>
          </View>
        ))}
      </View>
      {turn.terms ? <HText style={styles.quiet}>The site says: {turn.terms}</HText> : null}
      <Button label="Yes, go ahead" onPress={onApprove} />
      <HText style={styles.quiet}>Hestia will press “{turn.button}” once.</HText>
    </>
  );
}

const styles = StyleSheet.create({
  ask: { gap: 12 },
  reason: { fontSize: 16, lineHeight: 23 },
  facts: { borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: hestia.colors.ruleSoft },
  label: { fontSize: 15, lineHeight: 21, color: hestia.colors.muted },
  value: { flexShrink: 1, textAlign: 'right', fontFamily: hestia.fonts.semiBold, fontSize: 15, lineHeight: 21 },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
});
