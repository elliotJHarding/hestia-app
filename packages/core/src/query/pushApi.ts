import type { AxiosInstance } from 'axios';

/** Push notifications for this phone. Hand-written like chatApi.ts: not in the meals_model contract yet. */
export interface PushApi {
  /** Registers the phone's FCM token to the signed-in member. Safe to repeat. */
  registerDevice(token: string): Promise<void>;
}

export function createPushApi(axios: AxiosInstance, baseUrl: string): PushApi {
  return {
    registerDevice: async (token) => {
      await axios.put(`${baseUrl}/push/devices`, { token });
    },
  };
}
