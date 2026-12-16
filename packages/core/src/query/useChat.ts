import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ChatConversation, ChatConversationSummary } from './chatApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

/** How often an open chat checks for the agent's reply while one is pending. */
const REPLY_POLL_MS = 1500;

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
  return useQuery<ChatConversation>({
    queryKey: queryKeys.chat.conversation(id ?? ''),
    queryFn: () => chatApi.getConversation(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.awaitingReply ? REPLY_POLL_MS : false),
  });
}

/**
 * Starts a chat with its first message, so the server never holds an empty chat.
 * Resolves with the chat, which holds the pending reply.
 */
export function useStartChat() {
  const { chatApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<ChatConversation, unknown, { area: string | null; firstMessage: string }>({
    mutationFn: async ({ area, firstMessage }) => {
      const conversation = await chatApi.startConversation(area);
      return chatApi.sendMessage(conversation.id, firstMessage);
    },
    onSuccess: (conversation) => {
      queryClient.setQueryData(queryKeys.chat.conversation(conversation.id), conversation);
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}

export function useSendChatMessage(id: string) {
  const { chatApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<ChatConversation, unknown, string>({
    mutationFn: (text) => chatApi.sendMessage(id, text),
    // The response holds the member's message and the pending reply; writing it
    // to the cache starts the reply polling at once.
    onSuccess: (conversation) => {
      queryClient.setQueryData(queryKeys.chat.conversation(id), conversation);
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}
