import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { ChatConversation, ChatConversationSummary, OutgoingMessage } from './chatApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

/** How often an open chat checks for the agent's reply while one is pending. */
const REPLY_POLL_MS = 1000;

export function useChatConversations() {
  const { chatApi } = useMealsApi();
  return useQuery<ChatConversationSummary[]>({
    queryKey: queryKeys.chat.conversations,
    queryFn: () => chatApi.listConversations(),
  });
}

/**
 * One chat. The agent replies asynchronously, so the query polls while a reply
 * is pending and stops when it arrives or fails.
 */
export function useChatConversation(id: string | undefined) {
  const { chatApi } = useMealsApi();
  const chat = useQuery<ChatConversation>({
    queryKey: queryKeys.chat.conversation(id ?? ''),
    queryFn: () => chatApi.getConversation(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.awaitingReply ? REPLY_POLL_MS : false),
  });
  useRefreshAfterReply(chat.data?.awaitingReply);
  return chat;
}

/** The agent can change a todo, a car or a bill for its reply, or start its browser, so what the screens show can be old. */
function useRefreshAfterReply(awaitingReply: boolean | undefined) {
  const queryClient = useQueryClient();
  const wasAwaiting = useRef(false);
  useEffect(() => {
    if (wasAwaiting.current && awaitingReply === false) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.webJobs });
    }
    wasAwaiting.current = Boolean(awaitingReply);
  }, [awaitingReply, queryClient]);
}

/** A picture in a chat. It never changes. */
export function useChatPicture(conversationId: string, pictureId: string) {
  const { chatApi } = useMealsApi();
  return useQuery<string>({
    queryKey: queryKeys.chat.picture(pictureId),
    queryFn: () => chatApi.picture(conversationId, pictureId),
    staleTime: Infinity,
  });
}

/**
 * The server's answer to a sent message holds the message and the pending reply, so writing it to the cache starts
 * the reply polling at once. The device has the sent pictures already, so the chat shows those and loads nothing.
 */
function showSent(queryClient: QueryClient, conversation: ChatConversation, { pictures }: OutgoingMessage) {
  const sent = conversation.messages.filter(({ author }) => author === 'MEMBER').at(-1);
  sent?.pictures?.forEach((id, index) => queryClient.setQueryData(queryKeys.chat.picture(id), pictures[index]?.uri));
  queryClient.setQueryData(queryKeys.chat.conversation(conversation.id), conversation);
  void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
}

/**
 * Starts a chat with its first message, so the server never holds an empty chat.
 * Resolves with the chat, which holds the pending reply.
 */
export function useStartChat() {
  const { chatApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<ChatConversation, unknown, { area: string | null; firstMessage: OutgoingMessage }>({
    mutationFn: async ({ area, firstMessage }) => {
      const conversation = await chatApi.startConversation(area);
      return chatApi.sendMessage(conversation.id, firstMessage);
    },
    onSuccess: (conversation, { firstMessage }) => showSent(queryClient, conversation, firstMessage),
  });
}

/** The member's chat about a todo. The first time, it starts, with no message. */
export function useTodoChat() {
  const { chatApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<ChatConversation, unknown, string>({
    mutationFn: (todoId) => chatApi.todoConversation(todoId),
    onSuccess: (conversation) => queryClient.setQueryData(queryKeys.chat.conversation(conversation.id), conversation),
  });
}

/** Sends a message in the member's chat about a todo. Resolves with the chat, which holds the pending reply. */
export function useAskAboutTodo(todoId: string) {
  const { chatApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<ChatConversation, unknown, OutgoingMessage>({
    mutationFn: async (message) => {
      const conversation = await chatApi.todoConversation(todoId);
      return chatApi.sendMessage(conversation.id, message);
    },
    onSuccess: (conversation, message) => showSent(queryClient, conversation, message),
  });
}

export function useSendChatMessage(id: string) {
  const { chatApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<ChatConversation, unknown, OutgoingMessage>({
    mutationFn: (message) => chatApi.sendMessage(id, message),
    onSuccess: (conversation, message) => showSent(queryClient, conversation, message),
  });
}
