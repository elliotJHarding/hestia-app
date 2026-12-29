/** Shows the agent's page to the member, who taps and types in it. */
import { click } from './asks.js';
import { openMemberLink } from './memberLink.js';
import { readPageState } from './pageState.js';
import { streamPictures } from './pictures.js';
import { readView, WHOLE_PAGE } from './watchView.js';
import { choose, clearSecrets, describeFocus, fillLogin, readOrigin } from './focusedField.js';

/** The browser itself must start with this scale. Set on the page alone, Chromium draws card frames at the wrong size. */
export const PICTURE_SCALE = 2;
const PICTURE_QUALITY = 60;
const LARGEST_SIDE = 1600;
const LONGEST_PAGE_TEXT = 4_000;

/**
 * Resolves with 'gave_back', or with { paidAt, text } when the member paid on the phone, or with the outcome of the member's answer in the chat, or with null when the signal ends
 * the view first. `answers` holds the answers that this turn permits, by the type of their message.
 */
export async function runLiveView({ page, hide, turn, keys, openSocket, signal, answers }) {
  let size = { width: 390, height: 640 };
  let end;
  const ended = new Promise((resolve) => { end = resolve; });

  const mouse = (type, { x, y }, more = {}) => page.send('Input.dispatchMouseEvent', { type, x, y, ...more });

  const actions = {
    size: ({ width, height, look }) => {
      // The chat shows the page small, and the member does not touch it there. It keeps its own size.
      if (look) return showAsItIs();
      const within = (side) => Math.min(Math.max(Math.round(side), 200), LARGEST_SIDE);
      size = { width: within(width), height: within(height) };
      return showFromStart();
    },
    tap: async (point) => {
      await click(page, point);
      await tellFocus();
    },
    scroll: (way) => {
      if (waitingScroll === way) waitingScroll = null;
      return mouse('mouseWheel', way, { deltaX: 0, deltaY: way.deltaY });
    },
    text: async ({ value, secret }) => {
      if (secret) hide(value);
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', commands: ['selectAll'] });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA' });
      await page.send('Input.insertText', { text: value });
    },
    login: async ({ origin, username, password }) => {
      hide(password);
      await page.run(fillLogin, origin, username, password);
    },
    choose: ({ index }) => page.runInAll(choose, index),
    take_page: async () => link.tell({ type: 'page_state', state: await readPageState(page).catch(() => null) }),
    paid: ({ url, text }) => end({ paidAt: String(url), text: String(text).slice(0, LONGEST_PAGE_TEXT) }),
    give_back: () => end('gave_back'),
    ...Object.fromEntries(Object.entries(answers).map(([type, enter]) =>
      [type, async (message) => end(await enter(message).catch(() => 'failed'))])),
    alive: () => {},
  };

  // The page may change under any action. The member sees that in the next picture.
  let queue = Promise.resolve();
  let waitingScroll = null;
  function act({ type, ...message }) {
    if (type === 'seen') return pictures.seen();
    if (!Object.hasOwn(actions, type)) return;
    // A finger scrolls faster than a heavy page can follow. Scrolls that wait become one, so a tap never waits long.
    if (type === 'scroll' && waitingScroll) {
      waitingScroll.deltaY += message.deltaY;
      return;
    }
    waitingScroll = type === 'scroll' ? message : null;
    queue = queue.then(() => actions[type](message)).catch(() => {});
  }

  await page.send('Page.enable');
  const link = openMemberLink({ request: turn, keys, openSocket, onMessage: act });
  const pictures = streamPictures(page, link);
  page.onEvent = ({ method, params }) => {
    if (method === 'Page.screencastFrame') pictures.show(params);
    // The agent's client normally closes these, but it is held. An open dialog stops the page.
    if (method === 'Page.javascriptDialogOpening') void page.send('Page.handleJavaScriptDialog', { accept: params.type !== 'prompt' }).catch(() => {});
    if (method === 'Page.frameNavigated' && !params.frame.parentId) void tellPage();
  };

  async function tellPage() {
    const origin = await page.run(readOrigin).catch(() => null);
    if (origin) link.tell({ type: 'page', origin, ...size });
  }

  async function tellFocus() {
    const fields = await page.runInAll(describeFocus);
    link.tell({ type: 'field', field: fields.find(Boolean) ?? null });
  }

  async function showAsItIs() {
    await page.send('Emulation.clearDeviceMetricsOverride');
    await pictures.start(WHOLE_PAGE);
    link.tell({ type: 'page', ...await page.run(readView) });
  }

  async function showFromStart() {
    await page.send('Emulation.setDeviceMetricsOverride', { ...size, deviceScaleFactor: 0, mobile: false });
    await pictures.start({ quality: PICTURE_QUALITY, maxWidth: size.width * PICTURE_SCALE, maxHeight: size.height * PICTURE_SCALE });
    await tellPage();
  }

  signal.addEventListener('abort', () => end(null));
  if (signal.aborted) end(null);

  const outcome = await ended;
  link.close();
  await pictures.stop();
  await page.send('Emulation.clearDeviceMetricsOverride').catch(() => {});
  await page.runInAll(clearSecrets);
  return outcome;
}
