import { isAxiosError } from 'axios';

/** The server gives a refusal as a problem detail, for example "Connect the inbox of …". */
export function messageOf(e: unknown, fallback: string): string {
  if (isAxiosError(e) && typeof e.response?.data?.detail === 'string') {
    return e.response.data.detail;
  }
  return fallback;
}
