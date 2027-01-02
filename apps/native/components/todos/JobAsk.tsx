import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { MemberAnswer, Turn } from '@meals_client/live';
import type { Login } from '../../platform/siteVault';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { Thinking } from '../hestia/Thinking';
import { SiteForm } from '../live/SiteForm';
import { Button } from '../ui/Button';
import { Link } from '../ui/Link';
import { SignInAsk } from './SignInAsk';

/** A site can be slow. After this, the member can answer again. */
const ANSWER_TAKES_MS = 40_000;
const CODE_FIELD = [{ name: 'value', label: 'Code', type: 'text', autocomplete: 'one-time-code' }];
const WAITING = { sign_in: 'Signing in', code: 'Entering the code', approve: 'Pressing the button' } as const;

const siteOf = (turn: Turn) => new URL(turn.origin).host.replace(/^www\./, '');

/** True for a while after the member answered. */
export function useSentMark(): [boolean, () => void] {
  const [isSent, setIsSent] = useState(false);
  useEffect(() => {
    if (!isSent) return;
    const timer = setTimeout(() => setIsSent(false), ANSWER_TAKES_MS);
    return () => clearTimeout(timer);
  }, [isSent]);
  return [isSent, () => setIsSent(true)];
}

/** Whether the site's real page can open now. It loads before the member is asked, so that it opens at once. */
export type PageReadiness = 'loading' | 'ready' | 'failed';

/** What Hestia needs from the member now. They answer here, and open the page only to pay or when a site needs a person. */
export function JobAsk({ turn, answer, onSignIn, page }: {
  turn: Turn; answer: (message: MemberAnswer) => void; onSignIn: (login: Login, isTyped: boolean) => void;
  page: { readiness: PageReadiness; isDone: boolean; open: () => void; loadAgain: () => void };
}) {
  const [isSent, markSent] = useSentMark();
  const send = (message: MemberAnswer) => {
    answer(message);
    markSent();
  };

  if (isSent || page.isDone) return <Thinking steps={[]} activity={turn.kind ? WAITING[turn.kind] : 'Finishing off'} />;
  if (!turn.kind && page.readiness === 'loading') return <Thinking steps={[]} activity={`Getting ${siteOf(turn)} ready for you`} />;
  return (
    <View style={styles.ask}>
      <HText accessibilityLiveRegion="polite" style={styles.reason}>{turn.reason}</HText>
      {turn.kind === 'sign_in' ? (
        <SignInAsk
          turn={turn}
          onSignIn={(login, isTyped) => {
            onSignIn(login, isTyped);
            markSent();
          }} />
      ) : null}
      {turn.kind === 'code' ? (
        <SiteForm origin={turn.origin} fields={CODE_FIELD} submitLabel="Send the code" onSubmit={({ value }) => send({ type: 'code', value })} />
      ) : null}
      {turn.kind === 'approve' ? <Approval turn={turn} onApprove={() => send({ type: 'approve' })} /> : null}
      {turn.kind ? null : (
        <>
          {page.readiness === 'ready'
            ? <Button label={turn.pays ? `Pay on ${siteOf(turn)}` : `Open ${siteOf(turn)}`} onPress={page.open} />
            : <><HText style={styles.quiet}>{siteOf(turn)} didn’t open on this phone.</HText><Button label="Try again" onPress={page.loadAgain} /></>}
          <Link label="It doesn’t work on my phone" onPress={() => send({ type: 'cannot_move' })} />
        </>
      )}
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
      {turn.choices?.length ? (
        <HText style={styles.quiet}>I chose these myself: {turn.choices.map(({ label, value }) => `${label}: ${value}`).join(', ')}.</HText>
      ) : null}
      {turn.terms ? <HText style={styles.quiet}>The site says: {turn.terms}</HText> : null}
      <Button label="Yes, go ahead" onPress={onApprove} />
      <HText style={styles.quiet}>Hestia will press “{turn.button}” once. To change something, tell me below.</HText>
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
