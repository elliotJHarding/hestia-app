/**
 * Lets the member look at the page while the agent works. They cannot touch it. The page keeps its own size, because a
 * change would move things under the agent. Nothing is drawn while nobody watches.
 */
import { randomUUID } from 'node:crypto';
import { signTurn } from '@meals_client/live/protocol';
import { openMemberLink } from './memberLink.js';
import { streamPictures } from './pictures.js';

const QUALITY = 50;
const LARGEST = { maxWidth: 1280, maxHeight: 1600 };
/** The phone says every 20 seconds that it is there. */
const GONE_AFTER_MS = 45_000;

const readView = () => ({ origin: location.origin, width: innerWidth, height: innerHeight });

/** The request that lets the member's phone watch this job. */
export function watchRequest(keys, lastsMs) {
  const request = { id: randomUUID(), origin: '', reason: '', expiresAt: Date.now() + lastsMs, watch: true };
  return { request, signed: signTurn(request, keys.signSecretKey) };
}

export function openWatchView({ request, keys, openSocket, attach }) {
  let shown = null;
  let targetId = null;
  let lastSign = 0;
  let queue = Promise.resolve();

  const link = openMemberLink({
    request, keys, openSocket,
    onMessage: ({ type }) => {
      lastSign = Date.now();
      if (type === 'seen') shown?.pictures.seen();
      if (type === 'size') change(show);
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
    shown = { targetId, page, pictures };
    const tellPage = async () => link.tell({ type: 'page', ...await page.run(readView) });
    page.onEvent = ({ method, params }) => {
      if (method === 'Page.screencastFrame') pictures.show(params);
      if (method === 'Page.frameNavigated' && !params.frame.parentId) void tellPage().catch(() => {});
    };
    await page.send('Page.enable');
    await tellPage();
    await pictures.start({ quality: QUALITY, ...LARGEST });
  }

  return {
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
