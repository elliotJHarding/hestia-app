import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRandomBytes } from 'expo-crypto';
import {
  fromBase64, isNamedIn, lock, mayKeep, newVaultKey, ownPartOf, siteOf, toBase64, unlock, useRandomSource as setRandomSource, type SiteSession,
} from '@meals_client/live';
import { canUseBiometricAuthentication, deleteItemAsync, getItemAsync, setItemAsync } from './secureStore';
import { deleteVault, readVault, writeVault } from './vaultFile';

setRandomSource(getRandomBytes);

/**
 * What this phone keeps for the member's websites. It never goes to hestia-server.
 * A login is in secure storage, and each use of it needs a fingerprint. A session is too large for that storage, and a
 * job must start without a touch, so all sessions are in a locked file whose key is in secure storage.
 */
export interface Login {
  username: string;
  password: string;
}
export interface SavedSite {
  site: string;
  hasLogin: boolean;
  hasSession: boolean;
}
interface Contents {
  /** The addresses with a saved login. */
  logins: string[];
  sessions: SiteSession[];
}

const KEY = 'hestia.siteVaultKey';
const QUERY = ['saved-sites'] as const;
const EMPTY: Contents = { logins: [], sessions: [] };

/** One change at a time, so that none is lost. */
let queue: Promise<unknown> = Promise.resolve();
function inTurn<Result>(work: () => Promise<Result>): Promise<Result> {
  const result = queue.then(work);
  queue = result.catch(() => {});
  return result;
}

async function vaultKey(): Promise<Uint8Array> {
  const stored = await getItemAsync(KEY);
  if (stored) return fromBase64(stored);
  const key = newVaultKey();
  await setItemAsync(KEY, toBase64(key));
  return key;
}

/** Nothing, when the file does not open. The member then signs in again. */
async function read(): Promise<Contents> {
  const locked = await readVault();
  const text = locked && unlock(locked, await vaultKey());
  return text ? JSON.parse(text) : EMPTY;
}

const change = (next: (contents: Contents) => Contents) =>
  inTurn(async () => writeVault(lock(JSON.stringify(next(await read())), await vaultKey())));

/** Secure storage takes only letters, digits, dots and dashes in a name. */
const loginName = (origin: string) => `hestia.login.${origin.replace(/[^\w.-]/g, '_')}`;
const behindFingerprint = (authenticationPrompt: string) =>
  ({ requireAuthentication: true, keychainService: 'hestia.logins', authenticationPrompt });

/** False for a bank or an email provider, and on a phone with no fingerprint set up. */
export const canSaveLogin = (origin: string) => mayKeep(siteOf(origin)) && canUseBiometricAuthentication();

export const hasLogin = async (origin: string) => (await inTurn(read)).logins.includes(origin);

/** Asks for the fingerprint. Null when the phone lost the login, for example after a new fingerprint. */
export async function readLogin(origin: string): Promise<Login | null> {
  const stored = await getItemAsync(loginName(origin), behindFingerprint(`Sign in to ${siteOf(origin)}`));
  const saved: (Login & { origin: string }) | null = stored && JSON.parse(stored);
  if (saved?.origin === origin) return { username: saved.username, password: saved.password };
  await change((contents) => ({ ...contents, logins: contents.logins.filter((login) => login !== origin) }));
  return null;
}

/** Asks for the fingerprint, and takes the place of the old login of this address. */
export async function saveLogin(origin: string, { username, password }: Login): Promise<void> {
  if (!canSaveLogin(origin)) return;
  await setItemAsync(loginName(origin), JSON.stringify({ origin, username, password }), behindFingerprint(`Save your login for ${siteOf(origin)}`));
  await change((contents) => ({ ...contents, logins: [...contents.logins.filter((login) => login !== origin), origin] }));
}

/** Only for the sites that the approved brief names. A page on another site must not find the member signed in everywhere. */
export const sessionsFor = async (brief: string) => (await inTurn(read)).sessions.filter(({ site }) => isNamedIn(brief, site));

export function saveSessions(given: SiteSession[]): Promise<void> {
  const sessions = given.filter(({ site }) => mayKeep(site)).map(ownPartOf);
  return change((contents) => ({
    ...contents, sessions: [...contents.sessions.filter(({ site }) => !sessions.some((session) => session.site === site)), ...sessions],
  }));
}

const forgetLogin = (origin: string) => deleteItemAsync(loginName(origin), behindFingerprint(' '));

async function forgetSite(gone: string): Promise<void> {
  const { logins } = await inTurn(read);
  await Promise.all(logins.filter((origin) => siteOf(origin) === gone).map(forgetLogin));
  await change((contents) => ({
    logins: contents.logins.filter((origin) => siteOf(origin) !== gone), sessions: contents.sessions.filter(({ site }) => site !== gone),
  }));
}

/** When the member signs out: the next one on this phone gets nothing of it. */
export const forgetAllSites = () => inTurn(async () => {
  await Promise.all((await read()).logins.map(forgetLogin));
  await deleteVault();
  await deleteItemAsync(KEY);
});

export function useSavedSites() {
  return useQuery<SavedSite[]>({
    queryKey: QUERY,
    queryFn: async () => {
      const { logins, sessions } = await inTurn(read);
      const withLogin = new Set(logins.map(siteOf));
      const withSession = new Set(sessions.map(({ site }) => site));
      return [...new Set([...withLogin, ...withSession])].sort()
        .map((site) => ({ site, hasLogin: withLogin.has(site), hasSession: withSession.has(site) }));
    },
  });
}

export function useForgetSite() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: forgetSite, onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY }) });
}
