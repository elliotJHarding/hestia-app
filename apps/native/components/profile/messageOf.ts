import { isAxiosError } from 'axios';

/**
 * The server's reason for a refusal, for example "Connect the inbox of …": a problem detail, or Spring's message.
 * A server fault (5xx) shows the fallback, because its message is not for members.
 */
export function messageOf(e: unknown, fallback: string): string {
  if (!isAxiosError(e) || !e.response || e.response.status >= 500) {
    return fallback;
  }
  const { detail, message } = e.response.data ?? {};
  return [detail, message].find((reason) => typeof reason === 'string' && reason !== '') ?? fallback;
}
