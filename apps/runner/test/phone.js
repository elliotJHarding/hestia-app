/** Stands in for the Hestia app around the viewer: it opens connections, and it answers the fields that the member taps. */
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { handoverHtml } from '@meals_client/live/handover';
import { openTurn } from '@meals_client/live/protocol';

const SIZE = { width: 390, height: 780 };

export async function until(what, find, ms = 6_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(40)) {
    const found = await find();
    if (found) return found;
  }
  throw new Error(`No ${what} in ${ms} ms`);
}

export async function openPhone({ memberBrowser, agentChrome, hestia, pairing }) {
  const screen = await memberBrowser.newPage({ viewport: SIZE });
  let field = null;
  let turn = null;
  let look = false;
  let pageState = null;
  await screen.exposeFunction('appGets', async (text) => {
    const message = JSON.parse(text);
    if (message.type === 'loaded') await screen.evaluate(([keys, now, small]) => window.hestia.start(keys, now, small), [pairing, turn, look]);
    if (message.type === 'needs_connection') await screen.evaluate((url) => window.hestia.connect(url), hestia.memberUrl);
    if (message.type === 'field') field = message.field;
    if (message.type === 'page_state') pageState = message.state;
  });
  await screen.addInitScript(() => {
    window.ReactNativeWebView = { postMessage: (text) => window.appGets(text) };
    window.pictures = 0;
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function drawAndCount(...given) { window.pictures += 1; return draw.apply(this, given); };
  });

  /** The test asks the browser directly where something is, because the agent's own connection is held. */
  async function inAgentPage(act) {
    const direct = await chromium.connectOverCDP(agentChrome.url);
    try {
      return await act(direct.contexts()[0].pages().find((page) => page.url().startsWith('http')));
    } finally {
      await direct.close();
    }
  }
  const answer = (message) => screen.evaluate((given) => window.hestia.answer(given), message);

  const phone = {
    screen,
    openTurn: () => phone.open('turn'),
    /** What the runner signed for this phone: its turn, or its watch. */
    async open(kind, { inChat = false } = {}) {
      look = inChat;
      const signed = await until(kind, () => hestia.job[kind]);
      turn = openTurn(signed, pairing);
      await screen.goto(`${hestia.url}/view`);
      await phone.seesPage();
      return turn;
    },
    /** The small page in the chat, where the member answers without a touch on it. */
    openInChat: () => phone.open('turn', { inChat: true }),
    answer,
    seesPage: () => screen.waitForFunction(() => document.getElementById('picture').width > 300 && document.getElementById('status').textContent === '', null, { timeout: 8_000 }),
    async tap(selector, frame) {
      const box = await inAgentPage((page) => (frame ? page.frameLocator(frame).locator(selector) : page.locator(selector)).first().boundingBox());
      const stage = await screen.locator('#picture').boundingBox();
      await screen.mouse.click(stage.x + box.x + box.width / 2, stage.y + box.y + box.height / 2);
    },
    /** A real finger: it comes down, moves by these steps, and goes up. */
    async touch(selector, moves) {
      const box = await inAgentPage((page) => page.locator(selector).first().boundingBox());
      const stage = await screen.locator('#picture').boundingBox();
      let [x, y] = [stage.x + box.x + box.width / 2, stage.y + box.y + box.height / 2];
      await screen.mouse.move(x, y);
      await screen.mouse.down();
      for (const [dx, dy] of moves) await screen.mouse.move(x += dx, y += dy);
      await screen.mouse.up();
    },
    async tapField(label, frame) {
      field = null;
      await phone.tap(`label:has-text("${label}") input`, frame);
      return until(`form for ${label}`, () => field);
    },
    async type(label, value, frame) {
      const { secret } = await phone.tapField(label, frame);
      await answer({ type: 'text', value, secret });
    },
    async signIn({ username, password }) {
      const { kind, origin } = await phone.tapField('Email');
      if (kind !== 'login') throw new Error('The form is not a login form');
      await answer({ type: 'login', origin, username, password });
    },
    /** The site changes its page by itself. */
    changePage: (change) => inAgentPage((page) => page.evaluate(change)),
    /** Opens the page in the phone's own browser, as the app does: first the handover page, at the site's address. */
    async openRealPage() {
      await answer({ type: 'take_page' });
      const state = await until('page', () => pageState);
      const own = await (await memberBrowser.newContext()).newPage();
      const start = `${new URL(state.url).origin}/`;
      await own.route(start, (route) => route.fulfill({ contentType: 'text/html', body: handoverHtml(state) }));
      await own.goto(start).catch(() => {});
      await own.waitForURL(state.url);
      return own;
    },
    field: () => field,
    pageIsAt: (path) => inAgentPage((page) => page.waitForURL(`**${path}`, { timeout: 5_000 })),
    giveBack: () => screen.click('#give-back'),
    close: () => screen.close(),
  };
  return phone;
}
