import axios from 'axios';
import type { LoginResponse } from '@elliotJHarding/meals-api';
import { apiBaseUrl } from './config';
import { storeTokenPair } from './tokenStore';

/** The dev sign-in shows only in development builds. The server has the endpoint only under its localdev profile. */
export const devSignInAvailable = __DEV__;

/**
 * Signs in as a local test member without Google, for a local server, where
 * Google sign-in cannot work (the server has a dummy client secret).
 */
export async function devSignIn(email: string): Promise<void> {
  const response = await axios.post<LoginResponse>(`${apiBaseUrl()}/auth/dev-login`, null, {
    params: { email },
    headers: { 'X-Client-Type': 'mobile' },
  });
  const { accessToken, refreshToken } = response.data;
  if (!accessToken || !refreshToken) {
    throw new Error('The dev sign-in response has no tokens. Is the server on the localdev profile?');
  }
  await storeTokenPair(accessToken, refreshToken);
}
