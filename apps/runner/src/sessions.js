/**
 * What keeps the member signed in at the sites of one job. Between jobs it stays on their phone, and never on this
 * computer. Each part goes back only to the site that it came from.
 */
import { setTimeout as sleep } from 'node:timers/promises';
import { mayKeep, ownPartOf, siteOf } from '@meals_client/live/sites';

/** hestia-server passes on 2 MB at most, and a site can fill its storage with other things. */
const LARGEST_SESSION = 400_000;
const LARGEST_MESSAGE = 1_500_000;
const PAGE_OPENS_MS = 3_000;
const EMPTY_PAGE = Buffer.from('<!doctype html>').toString('base64');

const readLocal = () => ({ origin: location.origin, items: Object.entries(localStorage) });
function putLocal(origin, items) {
  if (location.origin !== origin) return false;
  for (const [name, value] of items) localStorage.setItem(name, value);
  return true;
}
const sizeOf = (value) => JSON.stringify(value).length;

export function createSessions({ gate, allowHttp = false }) {
  /** For each site where the member did something: its storage, by origin. */
  const kept = new Map();
  const isSecure = (address) => allowHttp || address.startsWith('https://');

  function keep(address) {
    const site = siteOf(address);
    if (mayKeep(site) && isSecure(address) && !kept.has(site)) kept.set(site, new Map());
  }

  /** The agent must not read what signs the member in. */
  const hideFromAgent = ({ cookies, storage }) =>
    gate.hideTokens([...cookies.map(({ value }) => value), ...storage.flatMap(({ items }) => items.map(([, value]) => value))]);

  async function putCookies(site, cookies) {
    hideFromAgent({ cookies, storage: [] });
    // One cookie that the browser refuses must not stop the others.
    await Promise.all(ownPartOf({ site, cookies, storage: [] }).cookies.map((cookie) =>
      gate.send('Storage.setCookies', { cookies: [toBrowser(cookie, site)] }).catch(() => {})));
  }

  /** Storage belongs to a page. This opens an empty one at each address, and the site itself hears nothing. */
  async function putStorage(storage) {
    if (!storage.length) return;
    const { targetId } = await gate.send('Target.createTarget', { url: 'about:blank' });
    try {
      const page = await gate.attach(targetId);
      page.onEvent = ({ method, params }) => {
        if (method === 'Fetch.requestPaused') {
          void page.send('Fetch.fulfillRequest', { requestId: params.requestId, responseCode: 200, body: EMPTY_PAGE }).catch(() => {});
        }
      };
      await page.send('Fetch.enable');
      for (const { origin, items } of storage) {
        await page.send('Page.navigate', { url: `${origin}/` });
        for (const end = Date.now() + PAGE_OPENS_MS; Date.now() < end; await sleep(50)) {
          if (await page.run(putLocal, origin, items).catch(() => false)) break;
        }
      }
    } finally {
      await gate.send('Target.closeTarget', { targetId });
    }
  }

  return {
    keep,
    putCookies,
    /** Signs the member in again, before the agent starts. Gives the names of the sites. */
    async putBack(sessions) {
      const own = sessions.filter(({ site }) => mayKeep(site)).map(ownPartOf);
      for (const { site, cookies, storage } of own) {
        const secure = storage.filter(({ origin }) => isSecure(origin));
        kept.set(site, new Map(secure.map(({ origin, items }) => [origin, items])));
        hideFromAgent({ cookies, storage: secure });
        await putCookies(site, cookies);
        await putStorage(secure);
      }
      return own.map(({ site }) => site);
    },
    /** For the phone to keep, as the browser has it now. */
    async read() {
      if (!kept.size) return [];
      for (const { targetId, url } of await gate.openPages()) {
        const storage = kept.get(siteOf(url));
        if (!storage || !isSecure(url)) continue;
        const page = await gate.attach(targetId);
        const local = await page.run(readLocal).catch(() => null);
        if (local) storage.set(local.origin, local.items);
        await page.close();
      }
      const all = await cookiesOf(gate);
      let left = LARGEST_MESSAGE;
      return [...kept].map(([site, storage]) => {
        const session = ownPartOf({ site, cookies: all, storage: [...storage].map(([origin, items]) => ({ origin, items })) });
        hideFromAgent(session);
        return sizeOf(session) > LARGEST_SESSION ? { ...session, storage: [] } : session;
      }).filter((session) => {
        const fits = sizeOf(session) <= Math.min(LARGEST_SESSION, left);
        if (fits) left -= sizeOf(session);
        return fits;
      });
    },
  };
}

/** Every cookie of the browser, also the HttpOnly ones, in the form that the phone knows. */
export async function cookiesOf(gate) {
  const { cookies } = await gate.send('Storage.getCookies');
  return cookies
    // One that belongs to a frame in another site's page has no place on the phone.
    .filter(({ domain, partitionKey }) => !partitionKey || siteOf(partitionKey.topLevelSite) === siteOf(`https://${domain.replace(/^\./, '')}`))
    .map(({ name, value, domain, path, secure, httpOnly, sameSite, expires, partitionKey }) =>
      ({ name, value, domain, path, secure, httpOnly, sameSite, expires, ...(partitionKey && { partitioned: true }) }));
}

function toBrowser({ name, value, domain, path, secure, httpOnly, sameSite, expires, partitioned }, site) {
  return {
    name, value, path, secure, httpOnly, sameSite,
    // Given a domain, the browser would send the cookie to the hosts below it too.
    ...(domain.startsWith('.') ? { domain } : { url: `${secure ? 'https' : 'http'}://${domain}${path}` }),
    ...(expires > 0 && { expires }),
    ...(partitioned && { partitionKey: { topLevelSite: `https://${site}`, hasCrossSiteAncestor: false } }),
  };
}
