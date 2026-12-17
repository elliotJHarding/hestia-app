import type { ApiClientConfig } from '@meals_client/core';

/**
 * Google sign-in on the web is not built yet (the native SDK has no web path).
 * In development, use the dev sign-in on the login screen.
 */
export function configureGoogleSignin(): void {}

export class SignInCancelledError extends Error {
  constructor() {
    super('Google sign-in was cancelled');
    this.name = 'SignInCancelledError';
  }
}

export async function signInAndAuthorise(_config: ApiClientConfig): Promise<string> {
  throw new Error('Google sign-in is not available on the web yet.');
}

/** The web app has no Google sign-in yet, so a member connects mail in the phone app. */
export const canConnectMail = false;

export async function requestMailAuthCode(): Promise<string> {
  throw new Error('Connect your inbox in the Hestia phone app.');
}
