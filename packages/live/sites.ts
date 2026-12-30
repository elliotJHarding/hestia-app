/** Which addresses belong together, and what a site keeps in a browser for a member who is signed in. */
import { getDomain, getDomainWithoutSuffix } from 'tldts';

/** a.github.io and b.github.io have different owners. */
const BY_OWNER = { allowPrivateDomains: true };

export interface Cookie {
  name: string;
  value: string;
  /** With a dot in front, the cookie also holds for the hosts below it. */
  domain: string;
  path: string;
  secure: boolean;
  httpOnly: boolean;
  /** Strict, Lax or None. */
  sameSite?: string;
  /** In seconds. Not above 0: until the browser closes. */
  expires: number;
  /** Only for the site's own pages. A passed robot check is often in one of these. */
  partitioned?: boolean;
}

/** What keeps a member signed in. It goes back only to the site that it came from. */
export interface SiteSession {
  site: string;
  cookies: Cookie[];
  storage: { origin: string; items: [string, string][] }[];
}

/** The part of an address that one owner has: www.britishgas.co.uk and id.britishgas.co.uk are both britishgas.co.uk. */
export function siteOf(address: string): string {
  const { hostname } = new URL(address);
  return getDomain(hostname, BY_OWNER) ?? hostname;
}

export function isOnSite(domain: string, site: string): boolean {
  const host = domain.replace(/^\./, '');
  return host === site || host.endsWith(`.${site}`);
}

/** The session with only what belongs to its site. */
export function ownPartOf({ site, cookies, storage }: SiteSession): SiteSession {
  return {
    site,
    cookies: cookies.filter(({ domain }) => isOnSite(domain, site)),
    storage: storage.filter(({ origin }) => isOnSite(new URL(origin).hostname, site)),
  };
}

const MONEY = ['barclays', 'barclaycard', 'hsbc', 'halifax', 'halifax-online', 'natwest', 'rbs', 'santander', 'nationwide', 'monzo', 'tsb',
  'firstdirect', 'virginmoney', 'revolut', 'chase', 'wise', 'americanexpress', 'capitalone', 'mbna', 'coinbase', 'paypal', 'klarna',
  'clearpay', 'stripe'];
const MAIL = ['google', 'gmail', 'googlemail', 'outlook', 'live', 'hotmail', 'microsoft', 'microsoftonline', 'office', 'yahoo', 'icloud', 'apple',
  'proton', 'protonmail', 'fastmail', 'zoho', 'aol', 'gmx', 'mail', 'tuta', 'tutanota'];

const nameOf = (site: string) => getDomainWithoutSuffix(site, BY_OWNER) ?? site;

/** False for banks and email providers: with one of those, a stranger could reach everything else. */
export function mayKeep(site: string): boolean {
  const name = nameOf(site);
  return !name.includes('bank') && ![...MONEY, ...MAIL].includes(name);
}

const LONGEST_NAME_IN_WORDS = 5;

/** Whether the words name the site, such as "British Gas" for britishgas.co.uk. An email address names nothing. */
export function isNamedIn(words: string, site: string): boolean {
  const name = nameOf(site).replace(/[^a-z0-9]/g, '');
  const parts = words.toLowerCase().replace(/\S+@\S+/g, ' ').split(/[^a-z0-9]+/).filter(Boolean);
  return parts.some((_, start) =>
    parts.slice(start, start + LONGEST_NAME_IN_WORDS).some((_, more) => parts.slice(start, start + more + 1).join('') === name));
}

/** Reads one line of Android's cookie store, which looks like a Set-Cookie header. */
export function readCookie(line: string, url: string): Cookie {
  const [pair, ...attributes] = line.split(/;\s*/);
  const split = pair.indexOf('=');
  const given = new Map(attributes.map((attribute) => {
    const [name, ...value] = attribute.split('=');
    return [name.toLowerCase(), value.join('=')];
  }));
  const sameSite = given.get('samesite');
  return {
    name: pair.slice(0, Math.max(split, 0)), value: pair.slice(split + 1),
    domain: given.get('domain') || new URL(url).hostname, path: given.get('path') || '/',
    secure: given.has('secure'), httpOnly: given.has('httponly'),
    ...(sameSite && { sameSite: sameSite[0].toUpperCase() + sameSite.slice(1).toLowerCase() }),
    expires: given.has('expires') ? Date.parse(given.get('expires')!) / 1000 : -1,
    ...(given.has('partitioned') && { partitioned: true }),
  };
}

/** The address that sets the cookie, and the line that Android's cookie store takes. */
export function writeCookie({ name, value, domain, path, secure, httpOnly, sameSite, expires, partitioned }: Cookie): { url: string; line: string } {
  const host = domain.replace(/^\./, '');
  return {
    url: `${secure ? 'https' : 'http'}://${host}${path}`,
    line: [
      `${name}=${value}`, `path=${path}`, domain !== host && `domain=${host}`, expires > 0 && `expires=${new Date(expires * 1000).toUTCString()}`,
      secure && 'secure', httpOnly && 'httponly', sameSite && `samesite=${sameSite}`, partitioned && 'partitioned',
    ].filter(Boolean).join('; '),
  };
}
