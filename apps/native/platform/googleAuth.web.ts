import type { ApiClientConfig, GoogleAuthCode } from '@meals_client/core';
import { googleWebClientId } from './config';
import { storeTokenPair } from './tokenStore';

/**
 * Google sign-in on the web, with the Google Identity Services popup (auth-code flow).
 *
 * The popup gives an auth code made with redirect_uri "postmessage". The server's
 * /auth/login/authcode exchanges it once, for identity and the offline grant. The app
 * sends X-Client-Type mobile on the web too, so the server answers with a JWT pair, as
 * it does for the phone app.
 *
 * The scopes match the server's GoogleAuthService.SCOPES, plus openid/email/profile for the
 * id_token, so the stored grant is the same as the phone app's.
 */
const SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/cloud-platform',
  'https://www.googleapis.com/auth/generative-language.retriever',
];

const GMAIL_READONLY = 'https://www.googleapis.com/auth/gmail.readonly';

const GIS_SCRIPT = 'https://accounts.google.com/gsi/client';

interface CodeResponse {
  code?: string;
  error?: string;
  error_description?: string;
}

interface CodeClientConfig {
  client_id: string;
  scope: string;
  ux_mode: 'popup';
  prompt?: 'consent' | 'select_account';
  login_hint?: string;
  callback: (response: CodeResponse) => void;
  error_callback?: (error: { type: string }) => void;
}

interface GoogleIdentityServices {
  accounts: { oauth2: { initCodeClient(config: CodeClientConfig): { requestCode(): void } } };
}

interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: { email?: string };
}

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

/** The user closed the Google popup — distinct from a real failure. */
export class SignInCancelledError extends Error {
  constructor() {
    super('Google sign-in was cancelled');
    this.name = 'SignInCancelledError';
  }
}

let gisLoading: Promise<GoogleIdentityServices> | null = null;

function loadGoogleIdentityServices(): Promise<GoogleIdentityServices> {
  gisLoading ??= new Promise((resolve, reject) => {
    const failed = () => {
      gisLoading = null;
      reject(new Error('Google sign-in did not load'));
    };
    const script = document.createElement('script');
    script.src = GIS_SCRIPT;
    script.async = true;
    script.onload = () => (window.google ? resolve(window.google) : failed());
    script.onerror = failed;
    document.head.appendChild(script);
  });
  return gisLoading;
}

/** Opens the Google popup and gives the auth code. */
async function requestCode(
  scopes: string[],
  options: Pick<CodeClientConfig, 'prompt' | 'login_hint'> = {},
): Promise<string> {
  const google = await loadGoogleIdentityServices();
  return new Promise((resolve, reject) => {
    google.accounts.oauth2
      .initCodeClient({
        client_id: googleWebClientId(),
        scope: scopes.join(' '),
        ux_mode: 'popup',
        ...options,
        callback: (response) =>
          response.code
            ? resolve(response.code)
            : reject(new Error(response.error_description ?? response.error ?? 'Google gave no auth code')),
        error_callback: (error) =>
          reject(error.type === 'popup_closed' ? new SignInCancelledError() : new Error(`Google sign-in failed: ${error.type}`)),
      })
      .requestCode();
  });
}

/** Nothing to set up: the Google script loads on first use. */
export function configureGoogleSignin(): void {}

/** Offered first when the member connects their inbox, because the server refuses any other account. */
let signedInEmail: string | undefined;

/** Signs in with Google and stores the server's JWT pair. */
export async function signInAndAuthorise(apiClient: ApiClientConfig): Promise<string> {
  const authCode = await requestCode(SCOPES);
  const { data } = await apiClient.axiosInstance.post<LoginResponse>(`${apiClient.baseUrl}/auth/login/authcode`, {
    authCode,
  });
  if (!data.accessToken || !data.refreshToken) {
    throw new Error('The server gave no session for the Google sign-in');
  }
  await storeTokenPair(data.accessToken, data.refreshToken);
  signedInEmail = data.user?.email;
  return authCode;
}

/** Mail can be connected on the web too. */
export const canConnectMail = true;

/**
 * Asks Google for read access to the member's inbox. prompt "consent" makes Google send a new
 * refresh token for the whole grant: without it, the server keeps the old one, which has no mail scope.
 */
export async function requestMailAuthCode(): Promise<GoogleAuthCode> {
  const authCode = await requestCode([...SCOPES, GMAIL_READONLY], { prompt: 'consent', login_hint: signedInEmail });
  return { authCode, codeFlow: 'WEB_POPUP' };
}
