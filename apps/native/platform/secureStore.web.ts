/**
 * Credential storage on the web, where expo-secure-store does not exist.
 *
 * localStorage is readable by any script on the page, so this is for local
 * development only. A deployed web build must sign in with core's cookie session
 * (webAdapters) instead of bearer tokens.
 */
export async function getItemAsync(key: string, _options?: object): Promise<string | null> {
  return globalThis.localStorage?.getItem(key) ?? null;
}

export async function setItemAsync(key: string, value: string, _options?: object): Promise<void> {
  globalThis.localStorage?.setItem(key, value);
}

export async function deleteItemAsync(key: string, _options?: object): Promise<void> {
  globalThis.localStorage?.removeItem(key);
}

/** A browser has no secure storage behind a fingerprint, so nothing that needs one is saved here. */
export const canUseBiometricAuthentication = () => false;
