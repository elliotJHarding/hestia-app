import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { siteOf, type Turn } from '@meals_client/live';
import { canSaveLogin, hasLogin, readLogin, type Login } from '../../platform/siteVault';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';
import { LOGIN_FIELDS, SiteForm } from '../live/SiteForm';
import { Button } from '../ui/Button';
import { Link } from './JobProposal';

/** A saved login takes one touch. Without one, the member enters it here once. */
export function SignInAsk({ turn, onSignIn }: { turn: Turn; onSignIn: (login: Login, isTyped: boolean) => void }) {
  /** Null until it is known. */
  const [usesSaved, setUsesSaved] = useState<boolean | null>(null);
  const site = siteOf(turn.origin);

  const touch = async () => {
    try {
      const login = await readLogin(turn.origin);
      if (login) onSignIn(login, false);
      else setUsesSaved(false);
    } catch {
      // The member closed the fingerprint window, or it did not know the finger. The button asks again.
    }
  };

  useEffect(() => {
    // A login that did not get in must not go again by itself: some sites then lock the account.
    const look = turn.again ? Promise.resolve(false) : hasLogin(turn.origin).catch(() => false);
    void look.then((isSaved) => {
      setUsesSaved(isSaved);
      if (isSaved) void touch();
    });
  }, []);

  if (usesSaved === null) return null;
  if (usesSaved) {
    return (
      <>
        <Button label={`Sign in to ${site} with your fingerprint`} onPress={() => void touch()} />
        <Link label="Use a different login" onPress={() => setUsesSaved(false)} />
      </>
    );
  }
  return (
    <>
      {turn.again ? <HText style={styles.again}>That didn’t get me in. Check your login and enter it again.</HText> : null}
      <SiteForm
        origin={turn.origin} fields={LOGIN_FIELDS} submitLabel={`Sign in to ${site}`}
        onSubmit={({ username, password }) => onSignIn({ username, password }, true)} />
      {canSaveLogin(turn.origin) ? <HText style={styles.quiet}>If it works, you can save it on this phone. Next time it only takes your fingerprint.</HText> : null}
    </>
  );
}

const styles = StyleSheet.create({
  again: { fontSize: 14, lineHeight: 20, color: hestia.colors.emberInk },
  quiet: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
});
