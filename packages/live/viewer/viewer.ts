/**
 * The live view of the runner's page, inside the Hestia app. The app shows the forms itself, so that the phone's
 * password manager can fill them. This page has its own JavaScript engine, which decrypts pictures fast enough.
 */
import { startChannel, toBytes, type Channel, type Pairing, type Turn } from '../protocol';
import type { PageState } from '../handover';
import type { AppMessage, Field, MemberAnswer } from '../messages';

type Point = { x: number; y: number };
type FromRunner =
  | { type: 'ready' } | { type: 'ended' } | { type: 'alive' }
  | { type: 'page'; origin: string; width: number; height: number }
  | { type: 'field'; field: Field | null }
  | { type: 'page_state'; state: PageState | null };

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage(text: string): void };
    hestia: {
      /** look: the page is small in the chat, and the member does not touch it there. */
      start(pairing: Pairing, turn: Turn, look?: boolean): void;
      connect(url: string): void;
      retryLater(): void;
      answer(message: MemberAnswer): void;
    };
  }
}

const FRAME = 1;
const RETRY_MS = 2_000;
/** A quiet connection longer than a minute is closed on the way. */
const ALIVE_MS = 20_000;
/** A finger rolls a little during a tap. Below this distance it is not a scroll. */
const TAP_DISTANCE = 24;

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const picture = find<HTMLCanvasElement>('picture');
const toApp = (message: AppMessage) => window.ReactNativeWebView?.postMessage(JSON.stringify(message));

let start: { pairing: Pairing; turn: Turn; look: boolean } | null = null;
/** Answers from before the runner was there. */
let unsent: MemberAnswer[] = [];
let socket: WebSocket | null = null;
let channel: Channel | null = null;
let ready = false;
let over = false;
let pageSize = { width: 0, height: 0 };

function send(message: object) {
  if (ready && channel && socket?.readyState === WebSocket.OPEN) {
    socket.send(channel.seal(toBytes(JSON.stringify(message))) as Uint8Array<ArrayBuffer>);
  }
}

/** Connects to the runner. When the connection goes, asks the app for a new one until the turn is over. */
function connect(url: string) {
  if (over || !start) return;
  const { pairing, turn } = start;
  ready = false;
  const live = new WebSocket(url);
  socket = live;
  live.binaryType = 'arraybuffer';
  const sayHello = () => {
    if (ready || live.readyState !== WebSocket.OPEN) return;
    const started = startChannel(turn, pairing);
    channel = started.channel;
    live.send(started.hello);
    // The runner was perhaps not there yet.
    setTimeout(sayHello, RETRY_MS);
  };
  live.onopen = sayHello;
  live.onmessage = ({ data }) => {
    const message = typeof data === 'string' ? null : channel?.open(new Uint8Array(data as ArrayBuffer));
    if (!message) return;
    if (message[0] === FRAME) void draw(message.subarray(1));
    else receive(JSON.parse(new TextDecoder().decode(message.subarray(1))));
  };
  live.onclose = () => { if (socket === live) retryLater(); };
}

function retryLater() {
  if (over) return;
  showStatus('Connecting again…');
  setTimeout(() => toApp({ type: 'needs_connection' }), RETRY_MS);
}

function receive(message: FromRunner) {
  if (message.type === 'ready') {
    ready = true;
    const { clientWidth: width, clientHeight: height } = find('stage');
    send({ type: 'size', width, height, look: start?.look });
    unsent.splice(0).forEach(send);
  }
  if (message.type === 'page') {
    pageSize = { width: message.width, height: message.height };
    find('site').textContent = message.origin === 'null' ? '' : new URL(message.origin).host.replace(/^www\./, '');
  }
  if (message.type === 'field' || message.type === 'page_state') toApp(message);
  if (message.type === 'ended') {
    over = true;
    showStatus(start?.turn.watch ? '' : 'Hestia has the page again.');
    toApp({ type: 'ended' });
  }
}

async function draw(jpeg: Uint8Array) {
  const image = await createImageBitmap(new Blob([jpeg as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })).catch(() => null);
  if (image) {
    if (picture.width !== image.width || picture.height !== image.height) Object.assign(picture, { width: image.width, height: image.height });
    picture.getContext('2d')!.drawImage(image, 0, 0);
    image.close();
    showStatus('');
  }
  send({ type: 'seen' });
}

/** The same place in the runner's page. */
function inPage(event: MouseEvent): Point {
  const shown = picture.getBoundingClientRect();
  return {
    x: ((event.clientX - shown.left) * pageSize.width) / shown.width,
    y: ((event.clientY - shown.top) * pageSize.height) / shown.height,
  };
}

let press: (Point & { moved: boolean }) | null = null;
picture.addEventListener('pointerdown', (event) => {
  // The member can zoom and move a page that they only watch, like any picture.
  if (start?.turn.watch || start?.look) return;
  picture.setPointerCapture(event.pointerId);
  press = { ...inPage(event), moved: false };
});
picture.addEventListener('pointermove', (event) => {
  if (!press) return;
  const now = inPage(event);
  if (!press.moved && Math.hypot(now.x - press.x, now.y - press.y) < TAP_DISTANCE) return;
  send({ type: 'scroll', ...now, deltaY: press.y - now.y });
  press = { ...now, moved: true };
});
picture.addEventListener('pointerup', (event) => {
  if (press && !press.moved) {
    showTap(event);
    // Where the finger came down, because it can roll off a small button.
    send({ type: 'tap', x: press.x, y: press.y });
  }
  press = null;
});
picture.addEventListener('pointercancel', () => { press = null; });
picture.addEventListener('wheel', (event) => {
  if (start?.turn.watch || start?.look) return;
  event.preventDefault();
  send({ type: 'scroll', ...inPage(event), deltaY: event.deltaY });
}, { passive: false });

/** The page itself answers later, so this shows at once that the tap arrived. */
function showTap({ clientX, clientY }: MouseEvent) {
  const mark = document.createElement('i');
  mark.className = 'tap';
  Object.assign(mark.style, { left: `${clientX}px`, top: `${clientY}px` });
  mark.onanimationend = () => mark.remove();
  document.body.append(mark);
}

const showStatus = (text: string) => { find('status').textContent = text; };
find('give-back').onclick = () => send({ type: 'give_back' });
find('stop').onclick = () => toApp({ type: 'stop' });
setInterval(() => send({ type: 'alive' }), ALIVE_MS);
window.hestia = {
  start(pairing, turn, look = false) {
    start = { pairing, turn, look };
    if (look) document.body.className = 'look';
    else if (turn.watch) {
      document.body.className = 'watch';
      find('stop').textContent = 'Stop this job';
    }
    toApp({ type: 'needs_connection' });
  },
  connect,
  retryLater,
  answer: (message) => { if (ready) send(message); else unsent.push(message); },
};
toApp({ type: 'loaded' });
