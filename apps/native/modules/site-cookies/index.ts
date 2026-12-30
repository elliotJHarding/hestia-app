import { requireNativeModule } from 'expo';

interface SiteCookies {
  /** Each line is like a Set-Cookie header. */
  read(url: string): Promise<string[]>;
  write(lines: { url: string; line: string }[]): Promise<void>;
  /** Also what the pages stored. */
  clear(): Promise<void>;
}

/** The cookies of this app's web views. Its own module, because a page cannot see an HttpOnly cookie. */
export default requireNativeModule<SiteCookies>('SiteCookies');
