/** Moves a page from the runner's browser to the member's phone, so that they pay on the real page. */

export interface PageState {
  url: string;
  cookies: { name: string; value: string; domain: string; path: string; secure: boolean; sameSite?: string; expires: number }[];
  local: [string, string][];
  session: [string, string][];
}

/**
 * A page for the site's own address. It puts the session back, and then opens the real page. The cookies lose their
 * HttpOnly mark, which only hides them from the site's own scripts.
 */
export function handoverHtml(state: PageState): string {
  // A "<" in the data could end the script.
  const data = JSON.stringify(state).replace(/</g, '\\u003c');
  return `<!doctype html><script>(${putBack})(${data})</script>`;
}

/** Runs in the phone's web view as text, so it must be complete alone. */
const putBack = `function (state) {
  state.cookies.forEach(function (cookie) {
    // A domain that starts with a dot also holds for the site's other hosts.
    document.cookie = [
      cookie.name + '=' + cookie.value, 'path=' + cookie.path,
      cookie.domain.charAt(0) === '.' && 'domain=' + cookie.domain.slice(1),
      cookie.expires > 0 && 'expires=' + new Date(cookie.expires * 1000).toUTCString(),
      cookie.secure && 'secure', cookie.sameSite && 'samesite=' + cookie.sameSite,
    ].filter(Boolean).join('; ');
  });
  state.local.forEach(function (item) { localStorage.setItem(item[0], item[1]); });
  state.session.forEach(function (item) { sessionStorage.setItem(item[0], item[1]); });
  location.replace(state.url);
}`;
