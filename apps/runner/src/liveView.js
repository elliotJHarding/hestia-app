/**
 * Shows the agent's page to the member, who taps and types in it. Everything travels in the encrypted channel.
 * Both sides can lose the connection, for example while the member is in their bank app, and come back to the same page.
 */
import { WebSocket } from 'ws';
import { acceptChannel, toBytes } from '@meals_client/live/protocol';
import { choose, clearSecrets, describeFocus, fillLogin, readOrigin } from './focusedField.js';

const FRAME = 1;
const JSON_MESSAGE = 0;
/** The browser itself must start with this scale. Set on the page alone, Chromium draws card frames at the wrong size. */
export const PICTURE_SCALE = 2;
const PICTURE_QUALITY = 60;
const LARGEST_SIDE = 1600;
/** Pictures on the way to the phone. More than one hides the travel time. Too many show the past on a slow connection. */
const MOST_UNSEEN = 3;
const RECONNECT_MS = 2_000;
/** A quiet connection longer than a minute is closed on the way. */
const ALIVE_MS = 20_000;

/** Resolves with true when the member gives the page back, and with false when the signal ends the view first. */
export async function runLiveView({ page, hide, turn, keys, openSocket, signal }) {
  let socket = null;
  const usedHellos = new Set();
  let channel = null;
  let size = { width: 390, height: 640 };
  let end;
  let over = false;
  const ended = new Promise((resolve) => { end = resolve; });

  page.onEvent = ({ method, params }) => {
    if (method === 'Page.screencastFrame') showFrame(params);
    // The agent's client normally closes these, but it is held. An open dialog stops the page.
    if (method === 'Page.javascriptDialogOpening') void page.send('Page.handleJavaScriptDialog', { accept: params.type !== 'prompt' }).catch(() => {});
    if (method === 'Page.frameNavigated' && !params.frame.parentId) tellPage();
  };
  await page.send('Page.enable');

  const send = (kind, bytes) => {
    if (!channel || socket?.readyState !== WebSocket.OPEN) return;
    const message = new Uint8Array(bytes.length + 1);
    message[0] = kind;
    message.set(bytes, 1);
    socket.send(channel.seal(message));
  };
  const tell = (message) => send(JSON_MESSAGE, toBytes(JSON.stringify(message)));

  // The browser makes the next picture only after the answer to the last one.
  let unseen = 0;
  let unansweredFrame = null;
  const answerFrame = (sessionId) => page.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  function showFrame({ data, sessionId }) {
    send(FRAME, Buffer.from(data, 'base64'));
    unseen += 1;
    if (unseen < MOST_UNSEEN) void answerFrame(sessionId);
    else unansweredFrame = sessionId;
  }
  function frameSeen() {
    unseen = Math.max(0, unseen - 1);
    if (unansweredFrame === null) return;
    void answerFrame(unansweredFrame);
    unansweredFrame = null;
  }

  async function tellPage() {
    const origin = await page.run(readOrigin).catch(() => null);
    if (origin) tell({ type: 'page', origin, ...size });
  }

  async function tellFocus() {
    const fields = await page.runInAll(describeFocus);
    tell({ type: 'field', field: fields.find(Boolean) ?? null });
  }

  /** Starts the pictures again, so that a member who comes back gets one at once. */
  async function showFromStart() {
    await page.send('Page.stopScreencast');
    unseen = 0;
    unansweredFrame = null;
    await page.send('Emulation.setDeviceMetricsOverride', { ...size, deviceScaleFactor: 0, mobile: false });
    await page.send('Page.startScreencast', {
      format: 'jpeg', quality: PICTURE_QUALITY, maxWidth: size.width * PICTURE_SCALE, maxHeight: size.height * PICTURE_SCALE,
    });
    await tellPage();
  }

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
  function act(type, message) {
    // A finger scrolls faster than a heavy page can follow. Scrolls that wait become one, so a tap never waits long.
    if (type === 'scroll' && waitingScroll) {
      waitingScroll.deltaY += message.deltaY;
      return;
    }
    waitingScroll = type === 'scroll' ? message : null;
    queue = queue.then(() => actions[type](message)).catch(() => {});
  }

  function connect() {
    if (signal.aborted) return;
    socket = openSocket();
    socket.on('error', () => {});
    socket.on('close', () => { if (!over) setTimeout(connect, RECONNECT_MS); });
    socket.on('message', (data, isBinary) => {
      if (!isBinary) return acceptMember(data.toString());
      const opened = channel?.open(new Uint8Array(data));
      if (!opened) return;
      const { type, ...message } = JSON.parse(new TextDecoder().decode(opened));
      if (type === 'seen') frameSeen();
      else if (Object.hasOwn(actions, type)) act(type, message);
    });
  }
  function acceptMember(hello) {
    if (usedHellos.has(hello)) return;
    const accepted = acceptChannel(hello, turn, keys.secret, keys.boxSecretKey);
    if (!accepted) return;
    usedHellos.add(hello);
    channel = accepted;
    tell({ type: 'ready' });
  }
  signal.addEventListener('abort', () => end(false));
  if (signal.aborted) end(false);
  connect();
  const alive = setInterval(() => tell({ type: 'alive' }), ALIVE_MS);

  const gaveBack = await ended;
  over = true;
  clearInterval(alive);
  tell({ type: 'ended' });
  await page.send('Page.stopScreencast').catch(() => {});
  await page.send('Emulation.clearDeviceMetricsOverride').catch(() => {});
  await page.runInAll(clearSecrets);
  socket.close();
  return gaveBack;
}
