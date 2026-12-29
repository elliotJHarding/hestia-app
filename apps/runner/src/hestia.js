/** The runner's side of hestia-server. The runner always calls out, so nothing here is public. */
import { WebSocket } from 'ws';

export function connectHestia({ apiUrl, token }) {
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };

  async function call(method, path, body) {
    const response = await fetch(`${apiUrl}/runner/jobs${path}`, {
      method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Hestia answered ${response.status} to ${method} ${path}`);
    return response.status === 204 ? null : response.json();
  }

  return {
    /** The next job, or null when none waits. */
    takeNext: () => call('POST', '/next', {}),
    statusOf: async (id) => (await call('GET', `/${id}`)).status,
    needMember: async (id, turn) => (await call('PUT', `/${id}/turn`, { turn })).status,
    goOn: async (id) => (await call('DELETE', `/${id}/turn`)).status,
    letWatch: (id, turn) => call('PUT', `/${id}/watch`, { turn }),
    addStep: (id, text) => call('POST', `/${id}/steps`, { text }),
    finish: (id, { done, text }) => call('POST', `/${id}/result`, { done, text }),
    openLive: (id) => new WebSocket(`${apiUrl.replace(/^http/, 'ws')}/runner/live/${id}`, { headers: { authorization: headers.authorization } }),
  };
}
