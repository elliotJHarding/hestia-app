import type { AxiosInstance } from 'axios';
import { dataUriOf } from './dataUri';

/**
 * Chat with the household agent (Hestia). Hand-written because the chat API is
 * not in the meals_model contract yet; these types mirror meals_server's ChatDtos.
 * Move them into the contract when the chat API settles.
 */
export type ChatAuthor = 'MEMBER' | 'AGENT';
export type ChatMessageStatus = 'COMPLETE' | 'PENDING' | 'FAILED';

export interface ChatMessage {
  id: number;
  author: ChatAuthor;
  status: ChatMessageStatus;
  /** Null while the agent's reply is pending; the failure reason when it failed. */
  text: string | null;
  createdAt: string;
  /** What the agent did for this reply, oldest first, for example a mail search. Empty for a member's message. */
  steps: string[];
  /** Hestia's browser found this, and the steps are what it did. An older server leaves it out. */
  fromWeb?: boolean;
  /** What Hestia does now, for example "Reading an email". Null unless this reply is pending. An older server leaves it out. */
  activity?: string | null;
  /** The ids of the pictures that the member sent with the message. An older server leaves it out. */
  pictures?: string[];
}

/** A picture on the member's device, on its way into a message. */
export interface OutgoingPicture {
  /** Where the device shows it from. */
  uri: string;
  name: string;
  mimeType: string;
  /** The picture's bytes, in a browser. A phone sends the file at uri. */
  file?: Blob;
}

/** A message needs words, a picture, or both. */
export interface OutgoingMessage {
  text: string;
  pictures: OutgoingPicture[];
}

export interface ChatConversationSummary {
  id: string;
  /** Null until the first message, which becomes the title. */
  title: string | null;
  /** The area the chat belongs to, for example "insurance"; null for no area. */
  area: string | null;
  /** The todo that the chat is about; null for none. */
  todoId: string | null;
  updatedAt: string;
  awaitingReply: boolean;
}

export interface ChatConversation {
  id: string;
  title: string | null;
  area: string | null;
  todoId: string | null;
  awaitingReply: boolean;
  messages: ChatMessage[];
}

export interface ChatApi {
  listConversations(): Promise<ChatConversationSummary[]>;
  startConversation(area: string | null): Promise<ChatConversation>;
  /** The member's own chat about a todo. The first time, it starts. */
  todoConversation(todoId: string): Promise<ChatConversation>;
  getConversation(id: string): Promise<ChatConversation>;
  sendMessage(id: string, message: OutgoingMessage): Promise<ChatConversation>;
  /** A picture in the chat as a data URI, fetched with the member's sign-in as every API call is. */
  picture(conversationId: string, pictureId: string): Promise<string>;
  /** A screen shows the chat's replies, so the server sends no notification about them. */
  markSeen(id: string): Promise<void>;
}

export function createChatApi(axios: AxiosInstance, baseUrl: string): ChatApi {
  const url = (path = '') => `${baseUrl}/chat/conversations${path}`;
  return {
    listConversations: async () => (await axios.get<ChatConversationSummary[]>(url())).data,
    startConversation: async (area) => (await axios.post<ChatConversation>(url(), { area })).data,
    todoConversation: async (todoId) => (await axios.post<ChatConversation>(url(), { todoId })).data,
    getConversation: async (id) => (await axios.get<ChatConversation>(url(`/${id}`))).data,
    sendMessage: async (id, message) =>
      (await axios.post<ChatConversation>(url(`/${id}/messages`), message.pictures.length ? formOf(message) : { text: message.text })).data,
    picture: async (conversationId, pictureId) => {
      const response = await axios.get<Blob>(url(`/${conversationId}/pictures/${pictureId}`), { responseType: 'blob' });
      return dataUriOf(response.data);
    },
    markSeen: async (id) => {
      await axios.post(url(`/${id}/seen`));
    },
  };
}

function formOf({ text, pictures }: OutgoingMessage): FormData {
  const form = new FormData();
  form.append('text', text);
  pictures.forEach(({ uri, name, mimeType, file }) => {
    if (file) form.append('picture', file, name);
    // React Native reads the file at uri when it sends the form. The DOM types do not know this form part.
    else form.append('picture', { uri, name, type: mimeType } as unknown as Blob);
  });
  return form;
}
