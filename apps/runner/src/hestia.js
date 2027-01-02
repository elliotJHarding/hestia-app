/** The runner's side of hestia-server. The runner always calls out, so nothing here is public. */
import { WebSocket } from 'ws';

export function connectHestia({ apiUrl, token }) {
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };

  async function call(method, path, body) {
    const response = await fetch(`${apiUrl}/runner/jobs${path}`, {
      method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      const { detail } = await response.json().catch(() => ({}));
      throw new Error(detail ?? `Hestia answered ${response.status} to ${method} ${path}`);
    }
    return response.status === 204 ? null : response.json();
  }

  return {
    /** The next job, or null when none waits. */
    takeNext: () => call('POST', '/next', {}),
    statusOf: async (id) => (await call('GET', `/${id}`)).status,
    /** { status, asking, hasNews }: asking until the last questions have an answer, hasNews when the member said something. */
    lookAt: (id) => call('GET', `/${id}`),
    ask: (id, site, questions) => call('PUT', `/${id}/questions`, { site, questions }),
    /** { text }: what the member said since the last time, or null. */
    takeNews: (id) => call('POST', `/${id}/news`, {}),
    needMember: async (id, turn) => (await call('PUT', `/${id}/turn`, { turn })).status,
    goOn: async (id) => (await call('DELETE', `/${id}/turn`)).status,
    letWatch: (id, turn) => call('PUT', `/${id}/watch`, { turn }),
    addStep: (id, text) => call('POST', `/${id}/steps`, { text }),
    /** facts: { about, name, value } for what a form can ask again. site: the host of the last page, from the browser. */
    finish: (id, { done, text, foundPart = false, paused = false, site, facts = [] }) => call('POST', `/${id}/result`, { done, foundPart, text, paused, site, facts }),
    openLive: (id) => new WebSocket(`${apiUrl.replace(/^http/, 'ws')}/runner/live/${id}`, { headers: { authorization: headers.authorization } }),
  };
}
