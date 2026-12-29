/** Shows the agent's page to the member, who taps and types in it. */
import { openMemberLink } from './memberLink.js';
import { streamPictures } from './pictures.js';
import { choose, clearSecrets, describeFocus, fillLogin, readOrigin } from './focusedField.js';

/** The browser itself must start with this scale. Set on the page alone, Chromium draws card frames at the wrong size. */
export const PICTURE_SCALE = 2;
const PICTURE_QUALITY = 60;
const LARGEST_SIDE = 1600;

/** Resolves with true when the member gives the page back, and with false when the signal ends the view first. */
export async function runLiveView({ page, hide, turn, keys, openSocket, signal }) {
  let size = { width: 390, height: 640 };
  let end;
  const ended = new Promise((resolve) => { end = resolve; });

  const mouse = (type, { x, y }, more = {}) => page.send('Input.dispatchMouseEvent', { type, x, y, ...more });

  const actions = {
    size: ({ width, height }) => {
      const within = (side) => Math.min(Math.max(Math.round(side), 200), LARGEST_SIDE);
      size = { width: within(width), height: within(height) };
      return showFromStart();
    },
    tap: async (point) => {
      await mouse('mouseMoved', point);
      await mouse('mousePressed', point, { button: 'left', clickCount: 1 });
      await mouse('mouseReleased', point, { button: 'left', clickCount: 1 });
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
    give_back: () => end(true),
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

  async function showFromStart() {
    await page.send('Emulation.setDeviceMetricsOverride', { ...size, deviceScaleFactor: 0, mobile: false });
    await pictures.start({ quality: PICTURE_QUALITY, maxWidth: size.width * PICTURE_SCALE, maxHeight: size.height * PICTURE_SCALE });
    await tellPage();
  }

  signal.addEventListener('abort', () => end(false));
  if (signal.aborted) end(false);

  const gaveBack = await ended;
  link.close();
  await pictures.stop();
  await page.send('Emulation.clearDeviceMetricsOverride').catch(() => {});
  await page.runInAll(clearSecrets);
  return gaveBack;
}
