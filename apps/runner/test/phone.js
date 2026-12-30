/** Stands in for the Hestia app around the viewer: it opens connections, and it answers for the member. */
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { handoverHtml, refillScript } from '@meals_client/live/handover';
import { openTurn } from '@meals_client/live/protocol';
import { readCookie, writeCookie } from '@meals_client/live/sites';

export async function until(what, find, ms = 6_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(40)) {
    const found = await find();
    if (found) return found;
  }
  throw new Error(`No ${what} in ${ms} ms`);
}

/** Android's cookie store takes a domain without a dot, and gives it back with one. */
const throughAndroid = ({ url, line }) => readCookie(line.replace('; domain=', '; domain=.'), url);

export async function openPhone({ memberBrowser, agentChrome, hestia, pairing }) {
  const screen = await memberBrowser.newPage();
  let turn = null;
  const received = [];
  await screen.exposeFunction('appGets', async (text) => {
    const message = JSON.parse(text);
    if (message.type === 'loaded') await screen.evaluate(([keys, now]) => window.hestia.start(keys, now), [pairing, turn]);
    else if (message.type === 'needs_connection') await screen.evaluate((url) => window.hestia.connect(url), hestia.memberUrl);
    else received.push(message);
  });
  await screen.addInitScript(() => {
    window.ReactNativeWebView = { postMessage: (text) => window.appGets(text) };
    window.pictures = 0;
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function drawAndCount(...given) { window.pictures += 1; return draw.apply(this, given); };
  });

  /** The test asks the browser directly, because the agent's own connection is held. */
  async function inAgentPage(act) {
    const direct = await chromium.connectOverCDP(agentChrome.url);
    try {
      return await act(direct.contexts()[0].pages().find((page) => page.url().startsWith('http')));
    } finally {
      await direct.close();
    }
  }

  /** Opens what the runner signed for this phone. */
  async function open(signed) {
    turn = openTurn(signed, pairing);
    await screen.goto(`${hestia.url}/view`);
    return turn;
  }

  const phone = {
    screen,
    /** The next turn: the agent can ask again at once after the last one. */
    openTurn: async () => open(await until('turn', () => hestia.job.turn?.id !== turn?.id && hestia.job.turn)),
    openWatch: async () => open(await until('watch', () => hestia.job.watch)),
    answer: (message) => screen.evaluate((given) => window.hestia.answer(given), message),
    signIn: async (login) => { await phone.openTurn(); await phone.answer({ type: 'sign_in', ...login }); },
    pictures: () => screen.evaluate(() => window.pictures),
    seesPage: () => screen.waitForFunction(() => document.getElementById('picture').width > 300, null, { timeout: 8_000 }),
    /** The newest message of this type. */
    received: (type) => received.findLast((message) => message.type === type),
    /** The site changes its page by itself. */
    changePage: (change) => inAgentPage((page) => page.evaluate(change)),
    /** Opens the page in the phone's own browser, as the app does: the cookies, then the handover page at the site's address. */
    async openRealPage() {
      await phone.answer({ type: 'take_page' });
      const { state } = await until('page', () => phone.received('page_state'));
      const context = await memberBrowser.newContext();
      await context.addCookies(state.cookies.map(writeCookie).map(throughAndroid));
      const real = await context.newPage();
      const start = `${new URL(state.url).origin}/`;
      await real.route(start, (route) => route.fulfill({ contentType: 'text/html', body: handoverHtml(state) }));
      await real.goto(start).catch(() => {});
      await real.waitForURL(state.url);
      await real.evaluate(refillScript(state));
      return real;
    },
    /** The member's "Done": where the real page is, what it shows, and what the site keeps in the phone now. */
    finish: async (real) => phone.answer({
      type: 'page_done', url: real.url(), text: await real.innerText('body'), cookies: await real.context().cookies(),
      local: await real.evaluate(() => Object.entries(localStorage)),
    }),
    close: () => screen.close(),
  };
  return phone;
}
