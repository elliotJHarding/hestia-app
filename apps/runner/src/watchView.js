/**
 * Shows the member a small picture of the page while the agent works. They cannot touch it. The page keeps its own size,
 * because a change would move things under the agent. Nothing is drawn while nobody watches.
 */
import { randomUUID } from 'node:crypto';
import { signTurn } from '@meals_client/live/protocol';
import { openMemberLink } from './memberLink.js';
import { streamPictures } from './pictures.js';

/** Enough to see what Hestia does. */
const SMALL_PICTURE = { quality: 40, maxWidth: 800, maxHeight: 1000 };
/** The phone says every 20 seconds that it is there. */
const GONE_AFTER_MS = 45_000;

/** The request that lets the member's phone watch this job. */
export function watchRequest(keys, lastsMs) {
  const request = { id: randomUUID(), origin: '', reason: '', expiresAt: Date.now() + lastsMs, watch: true };
  return { request, signed: signTurn(request, keys.signSecretKey) };
}

/** onSessions gets what the phone kept from the earlier jobs. */
export function openWatchView({ request, keys, openSocket, attach, onSessions }) {
  let shown = null;
  let targetId = null;
  let lastSign = 0;
  let queue = Promise.resolve();

  const link = openMemberLink({
    request, keys, openSocket,
    onMessage: ({ type, ...message }) => {
      lastSign = Date.now();
      if (type === 'seen') shown?.pictures.seen();
      if (type === 'watching') void change(show);
      if (type === 'sessions') onSessions(message);
    },
  });
  const change = (next) => { queue = queue.then(next).catch(() => {}); return queue; };
  const isWatched = () => Date.now() - lastSign < GONE_AFTER_MS;

  async function hide() {
    const old = shown;
    shown = null;
    await old?.pictures.stop();
    await old?.page.close();
  }

  async function show() {
    await hide();
    if (!targetId || !isWatched()) return;
    const page = await attach(targetId);
    const pictures = streamPictures(page, link);
    shown = { page, pictures };
    page.onEvent = ({ method, params }) => { if (method === 'Page.screencastFrame') pictures.show(params); };
    await page.send('Page.enable');
    await pictures.start(SMALL_PICTURE);
  }

  return {
    tell: link.tell,
    /** The page that the agent uses now. */
    follow(newest) {
      const changed = newest !== targetId;
      targetId = newest;
      if (shown && !isWatched()) void change(hide);
      else if (changed && isWatched()) void change(show);
    },
    async close() {
      await change(hide);
      link.close();
    },
  };
}
