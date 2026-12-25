import { isAxiosError } from 'axios';

/** The server explains a refusal in a problem detail, for example that the house has no address. */
export function problemOf(e: unknown, fallback: string): string {
  if (isAxiosError(e) && typeof e.response?.data?.detail === 'string') return e.response.data.detail;
  return fallback;
}
