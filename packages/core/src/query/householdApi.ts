import type { AxiosInstance } from 'axios';

/**
 * The member's place in a household, and the invites that let people in.
 * Hand-written like mailApi.ts, because this API is not in the meals_model contract yet.
 */

export interface HouseholdStatus {
  joined: boolean;
  /** The household connected its own agent, and it passed every test, so chats and Discovery work. */
  agentReady: boolean;
  /** The member accepted an invite and did not finish the welcome steps. */
  needsWelcome: boolean;
  /** The member runs this server, so they can open a household for somebody else. */
  operator: boolean;
  /** The first name of the person who runs this server. Null when nobody is named. */
  runBy: string | null;
  /** The member's own address, from their sign-in. */
  email: string;
}

/** What the invited person sees before they sign in. */
export interface InvitePreview {
  /** The name of the person who sent the invite. */
  invitedBy: string;
  /** Their Google photo. */
  invitedByPictureUrl: string | null;
  /** True for the first member of a new household. False to join the sender's own household. */
  opensHousehold: boolean;
}

/** The link works for one person. The server shows it once. */
export interface InviteLink {
  link: string;
  /** An ISO instant. */
  expiresAt: string;
}

export interface HouseholdApi {
  status(): Promise<HouseholdStatus>;
  /** The member finished the welcome steps. */
  welcomed(): Promise<void>;
  invite(): Promise<InviteLink>;
  /** For the operator: a new, separate household, and the invite for its first member. */
  open(): Promise<InviteLink>;
  /** Works with no sign-in. */
  preview(code: string): Promise<InvitePreview>;
  accept(code: string): Promise<void>;
}

export function createHouseholdApi(axios: AxiosInstance, baseUrl: string): HouseholdApi {
  const inviteUrl = (code: string) => `${baseUrl}/invites/${encodeURIComponent(code)}`;
  return {
    status: async () => (await axios.get<HouseholdStatus>(`${baseUrl}/household`)).data,
    welcomed: async () => {
      await axios.post(`${baseUrl}/household/welcomed`);
    },
    invite: async () => (await axios.post<InviteLink>(`${baseUrl}/household/invites`)).data,
    open: async () => (await axios.post<InviteLink>(`${baseUrl}/households`)).data,
    preview: async (code) => (await axios.get<InvitePreview>(inviteUrl(code))).data,
    accept: async (code) => {
      await axios.post(`${inviteUrl(code)}/accept`);
    },
  };
}
