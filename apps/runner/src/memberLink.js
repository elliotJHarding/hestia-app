/**
 * The runner's end of the encrypted connection to a member's phone, through hestia-server.
 * Both sides can lose it, for example while the member is in their bank app, and come back.
 */
import { WebSocket } from 'ws';
import { acceptChannel, toBytes } from '@meals_client/live/protocol';

const JSON_MESSAGE = 0;
const PICTURE = 1;
const RECONNECT_MS = 2_000;
/** A quiet connection longer than a minute is closed on the way. */
const ALIVE_MS = 20_000;

/** request: what the runner signed for the member, a turn or a watch. onMessage gets each message of a paired phone. */
export function openMemberLink({ request, keys, openSocket, onMessage }) {
  const usedHellos = new Set();
  let socket = null;
  let channel = null;
  let over = false;

  function send(kind, bytes) {
    if (!channel || socket?.readyState !== WebSocket.OPEN) return;
    const message = new Uint8Array(bytes.length + 1);
    message[0] = kind;
    message.set(bytes, 1);
    socket.send(channel.seal(message));
  }
  const tell = (message) => send(JSON_MESSAGE, toBytes(JSON.stringify(message)));

  function connect() {
    if (over) return;
    socket = openSocket();
    socket.on('error', () => {});
    socket.on('close', () => { if (!over) setTimeout(connect, RECONNECT_MS); });
    socket.on('message', (data, isBinary) => {
      if (!isBinary) return acceptMember(data.toString());
      const opened = channel?.open(new Uint8Array(data));
      if (opened) onMessage(JSON.parse(new TextDecoder().decode(opened)));
    });
  }
  function acceptMember(hello) {
    if (usedHellos.has(hello)) return;
    const accepted = acceptChannel(hello, request, keys.secret, keys.boxSecretKey);
    if (!accepted) return;
    usedHellos.add(hello);
    channel = accepted;
    tell({ type: 'ready' });
  }
  connect();
  const alive = setInterval(() => tell({ type: 'alive' }), ALIVE_MS);

  return {
    tell,
    sendPicture: (jpeg) => send(PICTURE, jpeg),
    close() {
      over = true;
      clearInterval(alive);
      tell({ type: 'ended' });
      socket.close();
    },
  };
}
