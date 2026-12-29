/** Sends pictures of a page to the member, as fast as their connection takes them. */

/** Pictures on the way to the phone. More than one hides the travel time. Too many show the past on a slow connection. */
const MOST_UNSEEN = 3;

export function streamPictures(page, link) {
  // The browser makes the next picture only after the answer to the last one.
  let unseen = 0;
  let unanswered = null;
  const answer = (sessionId) => page.send('Page.screencastFrameAck', { sessionId }).catch(() => {});

  return {
    show({ data, sessionId }) {
      link.sendPicture(Buffer.from(data, 'base64'));
      unseen += 1;
      if (unseen < MOST_UNSEEN) void answer(sessionId);
      else unanswered = sessionId;
    },
    /** The phone drew a picture. */
    seen() {
      unseen = Math.max(0, unseen - 1);
      if (unanswered === null) return;
      void answer(unanswered);
      unanswered = null;
    },
    /** Starts again, so that a member who comes back gets a picture at once. */
    async start({ quality, maxWidth, maxHeight }) {
      await page.send('Page.stopScreencast');
      unseen = 0;
      unanswered = null;
      await page.send('Page.startScreencast', { format: 'jpeg', quality, maxWidth, maxHeight });
    },
    stop: () => page.send('Page.stopScreencast').catch(() => {}),
  };
}
