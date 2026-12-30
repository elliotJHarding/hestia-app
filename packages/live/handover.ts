/** Moves a page from the runner's browser to the member's phone, so that they use the real page. */
import type { Cookie } from './sites';

export interface PageState {
  url: string;
  cookies: Cookie[];
  local: [string, string][];
  session: [string, string][];
}

/** The handover page has this mark, and the real page does not. */
export const HANDOVER_ID = 'hestia-handover';

/**
 * A page for the site's own address. It puts the site's storage back, and then opens the real page. The app itself sets
 * the cookies, because a page cannot set one that is HttpOnly.
 */
export function handoverHtml({ url, local, session }: PageState): string {
  // A "<" in the data could end the script.
  const data = JSON.stringify({ url, local, session }).replace(/</g, '\\u003c');
  return `<!doctype html><script id="${HANDOVER_ID}">(${putBack})(${data})</script>`;
}

/** Runs in the phone's web view as text, so it must be complete alone. */
const putBack = `function (state) {
  state.local.forEach(function (item) { localStorage.setItem(item[0], item[1]); });
  state.session.forEach(function (item) { sessionStorage.setItem(item[0], item[1]); });
  location.replace(state.url);
}`;
