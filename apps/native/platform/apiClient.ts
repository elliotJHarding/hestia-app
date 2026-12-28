import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import { Configuration, type TokenResponse } from '@elliotJHarding/meals-api';
import type { ApiClientConfig } from '@meals_client/core';
import { apiBaseUrl } from './config';
import {
  secureTokenStorage,
  getRefreshToken,
  storeTokenPair,
  clearTokens,
} from './tokenStore';
import { signalReauthRequired } from './reauth';

/**
 * Native bearer api-client, the native counterpart of core's createWebApiClient.
 *
 * Where web authenticates by replayed cookie (withCredentials), native carries a
 * bearer token and identifies itself as a mobile client so the server returns the
 * JWT token pair from /auth/login. Three transport concerns live here, none of
 * which exist on web:
 *  1. every request gets `Authorization: Bearer <accessToken>` (from SecureStore)
 *     and `X-Client-Type: mobile`;
 *  2. a 401 triggers a single refresh against /auth/refresh, stores the new pair,
 *     and retries the original request once;
 *  3. a refused refresh clears the tokens and raises the re-auth surface. A refresh that
 *     got no answer (no signal, or a server restart) keeps them for the next request.
 *
 * The same `Configuration` object is also handed to core's MealsApiProvider and
 * AuthProvider, so its `accessToken` function is the single source the generated
 * SDK reads — but the live attaching/refresh is done on the shared axios instance
 * below, which every SDK class is constructed against.
 */

/** A request we have already retried once, so the interceptor won't loop. */
interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

/** There is no session to continue: no refresh token, or the server refused it. */
class SessionEndedError extends Error {}

const isRefused = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 401;

function createAxios(baseUrl: string): AxiosInstance {
  const instance = axios.create({ baseURL: baseUrl });

  // Attach the bearer token + mobile marker to every outgoing request. The token
  // is read fresh from SecureStore each time so a refresh mid-session is picked up
  // by subsequent requests without rebuilding the instance.
  instance.interceptors.request.use(async (config) => {
    config.headers.set('X-Client-Type', 'mobile');
    const token = await secureTokenStorage.get();
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  });

  // Refresh-on-401: one attempt, then retry the original request once. The
  // /auth/refresh call is made on a BARE axios (not `instance`) so it cannot be
  // intercepted/retried recursively and carries no stale Authorization header.
  //
  // Requests that fail together share one refresh. Why: the server rotates the refresh
  // token, so a second refresh with the same token is refused and would sign the member out.
  let refreshInFlight: Promise<string> | null = null;

  const refreshAccessToken = async (): Promise<string> => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) throw new SessionEndedError('no refresh token');
    const refreshed = await axios.post<TokenResponse>(
      `${baseUrl}/auth/refresh`,
      { refreshToken },
      { headers: { 'X-Client-Type': 'mobile' } },
    );
    const next = refreshed.data;
    if (!next.accessToken || !next.refreshToken) {
      throw new Error('refresh response missing tokens');
    }
    await storeTokenPair(next.accessToken, next.refreshToken);
    return next.accessToken;
  };

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const original = error.config as RetriableConfig | undefined;
      const status = error.response?.status;

      if (status !== 401 || !original || original._retried) {
        return Promise.reject(error);
      }

      try {
        refreshInFlight ??= refreshAccessToken().finally(() => {
          refreshInFlight = null;
        });
        const accessToken = await refreshInFlight;

        original._retried = true;
        original.headers.set('Authorization', `Bearer ${accessToken}`);
        return instance(original);
      } catch (refreshError) {
        // The refresh got no answer, so the session can still be good. Reject with this error,
        // not the 401: core reads a 401 as signed out.
        if (!(refreshError instanceof SessionEndedError) && !isRefused(refreshError)) {
          return Promise.reject(refreshError);
        }
        // The session is dead. Clear it and surface the re-connect-Google state rather than
        // failing silently.
        await clearTokens();
        signalReauthRequired('refresh-failed');
        return Promise.reject(error);
      }
    },
  );

  return instance;
}

/**
 * Build the native ApiClientConfig. `accessToken` on the Configuration mirrors the
 * request interceptor (the SDK reads it for any code path that consults the
 * Configuration directly); the live header attaching + refresh is on the axios
 * instance shared by every SDK class.
 */
export function createNativeApiClient(): ApiClientConfig {
  const baseUrl = apiBaseUrl();
  const axiosInstance = createAxios(baseUrl);
  const configuration = new Configuration({
    basePath: baseUrl,
    accessToken: async () => (await secureTokenStorage.get()) ?? '',
  });
  return { baseUrl, configuration, axiosInstance };
}
