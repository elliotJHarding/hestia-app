/**
 * The phone's end of the connection to the runner, inside the Hestia app. It shows the small picture of the page while
 * Hestia works. This page has its own JavaScript engine, which decrypts pictures fast enough.
 */
import { startChannel, toBytes, type Channel, type Pairing, type Turn } from '../protocol';
import type { AppMessage, FromRunner, MemberAnswer } from '../messages';

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage(text: string): void };
    hestia: {
      start(pairing: Pairing, turn: Turn): void;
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

const picture = document.getElementById('picture') as HTMLCanvasElement;
const toApp = (message: AppMessage) => window.ReactNativeWebView?.postMessage(JSON.stringify(message));

let start: { pairing: Pairing; turn: Turn } | null = null;
/** Answers from before the runner was there. */
let unsent: MemberAnswer[] = [];
let socket: WebSocket | null = null;
let channel: Channel | null = null;
let ready = false;
let over = false;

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
  ready = false;
  if (!over) setTimeout(() => toApp({ type: 'needs_connection' }), RETRY_MS);
}

function receive(message: FromRunner) {
  if (message.type === 'alive') return;
  if (message.type === 'ready') {
    ready = true;
    if (start?.turn.watch) send({ type: 'watching' });
    unsent.splice(0).forEach(send);
    return;
  }
  over = message.type === 'ended';
  toApp(message);
}

async function draw(jpeg: Uint8Array) {
  const image = await createImageBitmap(new Blob([jpeg as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })).catch(() => null);
  if (image) {
    if (picture.width !== image.width || picture.height !== image.height) Object.assign(picture, { width: image.width, height: image.height });
    picture.getContext('2d')!.drawImage(image, 0, 0);
    image.close();
  }
  send({ type: 'seen' });
}

setInterval(() => send({ type: 'alive' }), ALIVE_MS);
window.hestia = {
  start(pairing, turn) {
    start = { pairing, turn };
    toApp({ type: 'needs_connection' });
  },
  connect,
  retryLater,
  answer: (message) => { if (ready) send(message); else unsent.push(message); },
};
toApp({ type: 'loaded' });
