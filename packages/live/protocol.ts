/**
 * What the member's phone and the household's runner say to each other. Both sides run this file.
 * hestia-server carries every message between them, and must not be able to read or change one.
 */
import nacl from 'tweetnacl';

/** The phone gets these from the runner's QR code, never through hestia-server. */
export interface Pairing {
  /** What the phone sends is encrypted for this key. */
  boxKey: string;
  /** The runner signs its requests with this key. */
  signKey: string;
  /** Proves to the runner that it talks with a paired phone. */
  secret: string;
}

/** What the member can answer in the chat, without the page. */
export type AskKind = 'sign_in' | 'code' | 'approve';

/** The runner asks for the member. Without a kind they use the site's real page. origin comes from its browser, reason from its agent. */
export interface Turn {
  id: string;
  origin: string;
  reason: string;
  expiresAt: number;
  /** Only to look while the agent works. The origin is empty. */
  watch?: boolean;
  kind?: AskKind;
  /** The page takes money. */
  pays?: boolean;
  /** For `sign_in`: a login did not get in before, in this job. The phone must not send the same one again by itself. */
  again?: boolean;
  /** For `approve`: the words on the one button that the runner will press. */
  button?: string;
  /** For `approve`: the price, the date and so on. The runner found each value on the page. */
  facts?: { label: string; value: string }[];
  /** For `approve`: what the agent chose by itself, because it changes nothing for the member. The agent's words. */
  choices?: { label: string; value: string }[];
  /** For `approve`: what the page says that the press accepts. */
  terms?: string;
}
export interface SignedTurn {
  id: string;
  body: string;
  signature: string;
}

interface Hello {
  turnId: string;
  origin: string;
  secret: string;
}

/** Not a web address, so that no website and no server ever gets the secret. */
const PAIRING_LINK = 'hestia-runner:';

/** React Native has no random source of its own that tweetnacl finds. */
export function useRandomSource(randomBytes: (length: number) => Uint8Array) {
  nacl.setPRNG((target, length) => target.set(randomBytes(length)));
}

export function pairingLink({ boxKey, signKey, secret }: Pairing): string {
  return PAIRING_LINK + [boxKey, signKey, secret].join('.');
}

export function readPairingLink(link: string): Pairing | null {
  const text = link.trim();
  if (!text.startsWith(PAIRING_LINK)) return null;
  const [boxKey, signKey, secret, ...more] = text.slice(PAIRING_LINK.length).split('.');
  const isKey = (key: string | undefined) => /^[A-Za-z0-9+/]{43}=$/.test(key ?? '');
  return [boxKey, signKey, secret].every(isKey) && more.length === 0 ? { boxKey, signKey, secret } : null;
}

export function signTurn(turn: Turn, signSecretKey: Uint8Array): SignedTurn {
  const body = JSON.stringify(turn);
  return { id: turn.id, body, signature: toBase64(nacl.sign.detached(toBytes(body), signSecretKey)) };
}

/** The turn, or null when the paired runner did not write it or its time is over. */
export function openTurn(signed: SignedTurn, pairing: Pairing, now = Date.now()): Turn | null {
  try {
    const genuine = nacl.sign.detached.verify(
      toBytes(signed.body), fromBase64(signed.signature), fromBase64(pairing.signKey));
    const turn: Turn | null = genuine ? JSON.parse(signed.body) : null;
    return turn && turn.expiresAt > now ? turn : null;
  } catch {
    return null;
  }
}

/** The phone's side: the first message to send, and the channel for all that follow. */
export function startChannel(turn: Turn, pairing: Pairing): { hello: string; channel: Channel } {
  const hello: Hello = { turnId: turn.id, origin: turn.origin, secret: pairing.secret };
  const oneTimeKeys = nacl.box.keyPair();
  const sharedKey = nacl.box.before(fromBase64(pairing.boxKey), oneTimeKeys.secretKey);
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const box = nacl.box.after(toBytes(JSON.stringify(hello)), nonce, sharedKey);
  return { hello: [oneTimeKeys.publicKey, nonce, box].map(toBase64).join('.'), channel: new Channel(sharedKey, 'member') };
}

/**
 * The runner's side. Null when the hello is not from a paired phone, or not for this turn.
 * The caller must refuse a hello that it already used, because its keys would repeat.
 */
export function acceptChannel(hello: string, turn: Turn, secret: string, boxSecretKey: Uint8Array): Channel | null {
  try {
    const [publicKey, nonce, box] = hello.split('.').map(fromBase64);
    const sharedKey = nacl.box.before(publicKey, boxSecretKey);
    const opened = nacl.box.open.after(box, nonce, sharedKey);
    if (!opened) return null;
    const said: Hello = JSON.parse(new TextDecoder().decode(opened));
    const isForThisTurn = said.turnId === turn.id && said.origin === turn.origin;
    return isForThisTurn && sameText(said.secret, secret) ? new Channel(sharedKey, 'runner') : null;
  } catch {
    return null;
  }
}

type Side = 'member' | 'runner';
const COUNTER_BYTES = 4;

/** Encrypts each message with a number that only grows, so that nobody can repeat or reorder messages. */
export class Channel {
  private sent = 0;
  private received = 0;
  private readonly key: Uint8Array;
  private readonly side: Side;

  constructor(key: Uint8Array, side: Side) {
    this.key = key;
    this.side = side;
  }

  seal(message: Uint8Array): Uint8Array {
    const number = ++this.sent;
    const box = nacl.box.after(message, nonceFor(this.side, number), this.key);
    const sealed = new Uint8Array(COUNTER_BYTES + box.length);
    new DataView(sealed.buffer).setUint32(0, number);
    sealed.set(box, COUNTER_BYTES);
    return sealed;
  }

  open(sealed: Uint8Array): Uint8Array | null {
    if (sealed.length <= COUNTER_BYTES) return null;
    const number = new DataView(sealed.buffer, sealed.byteOffset).getUint32(0);
    if (number <= this.received) return null;
    const message = nacl.box.open.after(
      sealed.subarray(COUNTER_BYTES), nonceFor(this.side === 'member' ? 'runner' : 'member', number), this.key);
    if (message) this.received = number;
    return message;
  }
}

function nonceFor(side: Side, number: number): Uint8Array {
  const nonce = new Uint8Array(nacl.box.nonceLength);
  nonce[0] = side === 'member' ? 1 : 2;
  new DataView(nonce.buffer).setUint32(nonce.length - COUNTER_BYTES, number);
  return nonce;
}

function sameText(a: string, b: string): boolean {
  const [left, right] = [toBytes(a), toBytes(b)];
  return left.length === right.length && nacl.verify(left, right);
}

export function toBase64(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}

export function fromBase64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

export function toBytes(text: string): Uint8Array {
  return Uint8Array.from(new TextEncoder().encode(text));
}
