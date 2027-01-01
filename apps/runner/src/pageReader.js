/**
 * Reads several pages at the same time, for a job that only looks things up. It presses nothing, so a cookie banner does
 * not stop it. The agent alone opens one page after the other, and waits some seconds for each.
 */
import { setTimeout as sleep } from 'node:timers/promises';

export const MOST_PAGES = 4;
const LONGEST_TEXT = 6_000;
const MOST_LINKS = 40;
const PAGE_OPENS_MS = 12_000;
const LOOK_EVERY_MS = 250;
const ANSWER_TAKES_MS = 500;
/** A page that fills itself in with a script is ready when its text stays the same for this many looks. */
const SAME_LOOKS = 3;
/** Less text is a page that still loads. */
const LITTLE_TEXT = 200;

/** Runs in the page, so it must be complete alone. */
function sizeOfText() {
  return document.readyState === 'loading' ? 0 : document.body?.innerText.length ?? 0;
}

/** Runs in the page. Gives what a reader sees, what the page folds away, and the facts that a shop gives to search engines. */
function readPage(mostLinks) {
  const plain = (text) => (text ?? '').replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  const isVisible = (element) => element.checkVisibility();
  const main = document.querySelector('main, [role=main]') ?? document.body;

  const folded = [...main.querySelectorAll('details:not([open]), [role=tabpanel], [role=region], [aria-hidden=true], [id]')]
    .filter((part) => part.matches('details') || (!isVisible(part) && (part.matches('[role=tabpanel], [role=region]') || document.querySelector(`[aria-controls="${CSS.escape(part.id || '-')}"]`))))
    .map((part) => plain(part.textContent)).filter((text) => text.length > 40);

  const products = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) => {
    try {
      const data = JSON.parse(script.textContent);
      return [data].flat().flatMap((item) => item['@graph'] ?? item);
    } catch { return []; }
  }).filter((item) => [item?.['@type']].flat().includes('Product')).flatMap(({ name, offers }) => [offers].flat().filter(Boolean)
    .map((offer) => [name, offer.price ?? offer.lowPrice, offer.priceCurrency, String(offer.availability ?? '').split('/').pop()].filter(Boolean).join(', ')));

  const links = new Map();
  for (const link of main.querySelectorAll('a[href]')) {
    const words = plain(link.innerText || link.getAttribute('aria-label') || link.querySelector('img')?.alt).replaceAll('\n', ' ').slice(0, 90);
    const address = link.href.replace(/#.*/, '');
    if (words.length > 2 && /^https?:/.test(address) && address !== location.href && !links.has(address) && !link.closest('nav, header, footer')) links.set(address, words);
    if (links.size === mostLinks) break;
  }
  return {
    url: location.href, title: document.title, text: plain(main.innerText) || plain(document.body.innerText),
    folded: [...new Set(folded)].join('\n'), products: [...new Set(products)].slice(0, 20), links: [...links].map(([address, words]) => `${words}: ${address}`),
  };
}

const part = (name, lines) => (lines.length ? `${name}:\n${lines.join('\n')}` : null);
const inWords = ({ url, title, text, folded, products, links }) => [
  `## ${title}\n${url}`, part('Products', products), text.slice(0, LONGEST_TEXT), folded && part('Folded away', [folded.slice(0, LONGEST_TEXT / 2)]), part('Links', links),
].filter(Boolean).join('\n\n');

/** onRead gets { url, title } of each page that opened. */
export function createPageReader({ gate, onRead, allowHttp = false }) {
  /** Stays open, so that the member who watches has something to see. */
  let lastTab = null;
  const closeTab = (targetId) => gate.send('Target.closeTarget', { targetId }).catch(() => {});

  async function read(address) {
    const url = URL.parse(String(address));
    if (!url || !(url.protocol === 'https:' || (allowHttp && url.protocol === 'http:'))) return { failed: `${address}: this is not a secure address (https).` };
    const { targetId } = await gate.send('Target.createTarget', { url: 'about:blank' });
    try {
      const page = await gate.attach(targetId);
      page.onEvent = ({ method }) => {
        if (method === 'Page.javascriptDialogOpening') void page.send('Page.handleJavaScriptDialog', { accept: false }).catch(() => {});
      };
      await page.send('Page.enable');
      // Only one tab is in front. Without this the others draw nothing and run their scripts late.
      await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      const problem = await open(page, url.href);
      if (problem) return { targetId, failed: `${url.href}: did not open (${problem}).` };
      const found = await page.run(readPage, MOST_LINKS);
      await page.close();
      if (!/^https?:/.test(found.url)) return { targetId, failed: `${url.href}: did not open in time.` };
      onRead(found);
      return { targetId, found };
    } catch (error) {
      return { targetId, failed: `${url.href}: ${error.message}.` };
    }
  }

  return async function readPages(addresses) {
    const before = lastTab;
    const pages = await Promise.all([...new Set(addresses)].slice(0, MOST_PAGES).map(read));
    const tabs = pages.map(({ targetId }) => targetId).filter(Boolean);
    lastTab = tabs.at(-1) ?? before;
    await Promise.all([before, ...tabs].filter((tab) => tab && tab !== lastTab).map(closeTab));
    return pages.map(({ found, failed }) => (found ? inWords(found) : failed)).join('\n\n---\n\n');
  };
}

/** Waits until the page is filled. Gives the problem when the browser cannot open it. */
async function open(page, url) {
  let problem = null;
  // Not awaited: a slow site answers later than a command may take, and the page still opens.
  void page.send('Page.navigate', { url }).then(({ errorText }) => { problem = errorText; }, () => {});
  let size = 0;
  let same = 0;
  for (const end = Date.now() + PAGE_OPENS_MS; !problem && Date.now() < end && same < SAME_LOOKS; await sleep(LOOK_EVERY_MS)) {
    // A page that changes gives an error, or no answer at all.
    const now = await Promise.race([page.run(sizeOfText).catch(() => 0), sleep(ANSWER_TAKES_MS, 0)]);
    same = now > LITTLE_TEXT && now === size ? same + 1 : 0;
    size = now;
  }
  return problem;
}
