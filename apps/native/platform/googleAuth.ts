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
 * Native performs /auth/login itself and persists the returned JWT pair; the
 * AuthProvider's whoAmI() then reflects the new session. Core still owns whoAmI (bootstrap) and logout.
 */
/**
 * What Hestia asks for after the sign-in, each when the member first needs it. A sign-in asks only who they are.
 * receipts: Meals reads a receipt with Google's AI, in the member's name. calendarRead: see events. calendar: also
 * change them.
 */
const ACCESS_SCOPES = {
  mail: ['https://www.googleapis.com/auth/gmail.readonly'],
  calendarRead: ['https://www.googleapis.com/auth/calendar.readonly'],
  calendar: ['https://www.googleapis.com/auth/calendar.readonly', 'https://www.googleapis.com/auth/calendar.events'],
  receipts: [
    'https://www.googleapis.com/auth/cloud-platform',
    'https://www.googleapis.com/auth/generative-language.retriever',
  ],
};

export type GoogleAccess = keyof typeof ACCESS_SCOPES;

let configured = false;

/**
 * Configure GoogleSignin once, for a sign-in that asks only who the member is. `webClientId` is the server's WEB
 * OAuth client, read from config: Google makes the idToken for it.
 */
export function configureGoogleSignin(): void {
  if (configured) return;
  GoogleSignin.configure({
    webClientId: googleWebClientId(),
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
 * Run the native sign-in and the server login, and store the JWT pair that authenticates every later request.
 * Throws {@link SignInCancelledError} if the member dismissed the sheet, and any other error for a real failure.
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

  const { idToken } = response.data;
  if (!idToken) {
    throw new Error('Google sign-in returned no idToken');
  }

  const authApi = new AuthenticationApi(
    apiClient.configuration,
    apiClient.baseUrl,
    apiClient.axiosInstance,
  );

  const request: LoginRequest = { token: idToken };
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
 * all the access that the member's grant must have: useGoogleAccess does that.
 *
 * On Android, GoogleSignin.addScopes() returns no auth code, so this signs in again with the
 * scopes added. forceCodeForRefreshToken makes Google send a new refresh token for the whole grant:
 * without it, the server keeps the old refresh token, which has fewer scopes.
 * accountName offers the account of the last sign-in first; the server refuses any other account.
 * Afterwards the normal configuration comes back, so a later sign-in asks for no extra access.
 */
export async function requestAuthCode(access: GoogleAccess[]): Promise<GoogleAuthCode> {
  GoogleSignin.configure({
    webClientId: googleWebClientId(),
    offlineAccess: true,
    forceCodeForRefreshToken: true,
    accountName: GoogleSignin.getCurrentUser()?.user.email,
    scopes: access.flatMap((one) => ACCESS_SCOPES[one]),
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
