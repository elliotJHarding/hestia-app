import {
  GoogleSignin,
  isSuccessResponse,
  isCancelledResponse,
} from '@react-native-google-signin/google-signin';
import { AuthenticationApi, type LoginRequest } from '@elliotJHarding/meals-api';
import type { ApiClientConfig, GoogleAuthCode } from '@meals_client/core';
import { googleWebClientId } from './config';
import { storeTokenPair } from './tokenStore';

/**
 * Native Google Sign-In + server login.
 *
 * This owns the one part of the login the shared core CANNOT do: core's
 * AuthOrchestrator.login posts only `{ token }`, but the native offline grant
 * needs `{ token, authCode }` (the server exchanges the serverAuthCode for an
 * offline refresh token). So native performs the authCode-bearing /auth/login
 * itself and persists the returned JWT pair; the AuthProvider's whoAmI() then
 * reflects the new session. Core still owns whoAmI (bootstrap) and logout.
 *
 * The three scopes match the server's GoogleAuthService.SCOPES exactly so the
 * offline grant requested at login and the one requested by linkCalendar are
 * identical (no scope clobber): calendar.readonly, cloud-platform,
 * generative-language.retriever.
 */
const SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/cloud-platform',
  'https://www.googleapis.com/auth/generative-language.retriever',
];

/** Consents that a member adds after the sign-in. */
const EXTRA_SCOPES = {
  mail: 'https://www.googleapis.com/auth/gmail.readonly',
  calendar: 'https://www.googleapis.com/auth/calendar.events',
};

export type ExtraAccess = keyof typeof EXTRA_SCOPES;

let configured = false;

/**
 * Configure GoogleSignin once. `offlineAccess: true` is what makes signIn() return
 * a serverAuthCode; `webClientId` is the server's WEB OAuth client (read from
 * config, never hardcoded) and is the client the serverAuthCode is exchanged
 * against server-side.
 */
export function configureGoogleSignin(): void {
  if (configured) return;
  GoogleSignin.configure({
    webClientId: googleWebClientId(),
    offlineAccess: true,
    scopes: SCOPES,
  });
  configured = true;
}

/** The user cancelled the Google sign-in sheet — distinct from a real failure. */
export class SignInCancelledError extends Error {
  constructor() {
    super('Google sign-in cancelled');
    this.name = 'SignInCancelledError';
  }
}

/**
 * Run the native sign-in and the authCode-bearing server login.
 *
 * Resolves with the Google idToken (the credential the AuthProvider then feeds to
 * its own login() to sync the user). Throws {@link SignInCancelledError} if the
 * user dismissed the sheet, and any other error for a real failure.
 *
 * Steps:
 *  1. native sign-in -> { idToken, serverAuthCode } (one consent for identity +
 *     offline access);
 *  2. POST /auth/login { token: idToken, authCode: serverAuthCode } as a mobile
 *     client -> JWT pair (the server also best-effort exchanges serverAuthCode for
 *     the offline refresh token);
 *  3. store the JWT access+refresh pair so every subsequent request authenticates.
 */
export async function signInAndAuthorise(
  apiClient: ApiClientConfig,
): Promise<string> {
  configureGoogleSignin();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

  const response = await GoogleSignin.signIn();
  if (isCancelledResponse(response)) {
    throw new SignInCancelledError();
  }
  if (!isSuccessResponse(response)) {
    throw new Error('Google sign-in did not complete');
  }

  const { idToken, serverAuthCode } = response.data;
  if (!idToken) {
    throw new Error('Google sign-in returned no idToken');
  }

  const authApi = new AuthenticationApi(
    apiClient.configuration,
    apiClient.baseUrl,
    apiClient.axiosInstance,
  );

  const request: LoginRequest = {
    token: idToken,
    // serverAuthCode is null only if offlineAccess/webClientId were misconfigured;
    // send it when present so the server can grant offline access.
    authCode: serverAuthCode ?? undefined,
  };

  const login = await authApi.login(request);
  // The mobile login response is the token-bearing LoginResponse. Persist both
  // halves; the access token authenticates requests, the refresh token feeds the
  // 401 refresh interceptor.
  const data = login.data as { accessToken?: string; refreshToken?: string };
  if (data.accessToken && data.refreshToken) {
    await storeTokenPair(data.accessToken, data.refreshToken);
  }

  return idToken;
}

/** Mail and the calendar can be connected on this platform. */
export const canConnectGoogle = true;

/**
 * Asks Google for more access, and gives the auth code for the server. The new grant replaces the old one, so name
 * all the access that the member's grant must have: also what they connected before.
 *
 * On Android, GoogleSignin.addScopes() returns no auth code, so this signs in again with the
 * scopes added. forceCodeForRefreshToken makes Google send a new refresh token for the whole grant:
 * without it, the server keeps the old refresh token, which has fewer scopes.
 * accountName offers the account of the last sign-in first; the server refuses any other account.
 * Afterwards the normal configuration comes back, so a later sign-in asks for no extra access.
 */
export async function requestAuthCode(access: ExtraAccess[]): Promise<GoogleAuthCode> {
  GoogleSignin.configure({
    webClientId: googleWebClientId(),
    offlineAccess: true,
    forceCodeForRefreshToken: true,
    accountName: GoogleSignin.getCurrentUser()?.user.email,
    scopes: [...SCOPES, ...access.map((extra) => EXTRA_SCOPES[extra])],
  });
  configured = false;
  try {
    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) {
      throw new SignInCancelledError();
    }
    if (!isSuccessResponse(response) || !response.data.serverAuthCode) {
      throw new Error('Google gave no auth code');
    }
    return { authCode: response.data.serverAuthCode, codeFlow: 'NATIVE' };
  } finally {
    configureGoogleSignin();
  }
}
