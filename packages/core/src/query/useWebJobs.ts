import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';
import type { WebJob, WebJobPlan, WebJobs, WebJobsApi, WebJobStatus } from './webJobsApi';

const LOOK_EVERY_MS = 2_500;
const LOOK_AT_PLAN_EVERY_MS = 2_000;
const ACTIVE: WebJobStatus[] = ['WAITING', 'WORKING', 'NEEDS_MEMBER'];

export const isWebJobActive = ({ status }: WebJob) => ACTIVE.includes(status);

/** What Hestia does in its browser. While it works on something, this looks again every few seconds. */
export function useWebJobs() {
  const { webJobsApi } = useMealsApi();
  return useQuery<WebJobs>({
    queryKey: queryKeys.webJobs,
    queryFn: () => webJobsApi.list(),
    refetchInterval: ({ state }) => (state.data?.jobs.some(isWebJobActive) ? LOOK_EVERY_MS : false),
  });
}

/**
 * The newest job of a chat. Its result is a message in the chat, so the chat loads again when the job ends. A short job
 * can be over before this sees it work.
 */
export function useChatJob(chatId: string | undefined): WebJob | undefined {
  const queryClient = useQueryClient();
  const { data } = useWebJobs();
  const job = chatId ? data?.jobs.find((candidate) => candidate.chatId === chatId) : undefined;
  const endedAt = job?.endedAt;
  useEffect(() => {
    if (!endedAt || !chatId) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversation(chatId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
  }, [endedAt, chatId, queryClient]);
  return job;
}

/** Hestia writes the job while the member waits on the form. Each visit to the form starts with a new look. */
export function useWebJobPlan(todoId: string) {
  const { webJobsApi } = useMealsApi();
  const queryClient = useQueryClient();
  const queryKey = queryKeys.webJobPlan(todoId);
  return useQuery<WebJobPlan>({
    queryKey,
    queryFn: () => (queryClient.getQueryData(queryKey) ? webJobsApi.plan(todoId) : webJobsApi.startPlan(todoId)),
    refetchInterval: ({ state }) => (state.data?.state === 'PREPARING' ? LOOK_AT_PLAN_EVERY_MS : false),
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
}

/** Gives a todo to Hestia. The member approves the brief: it is all that the browser agent gets. */
export function useAskForWebJob() {
  return useWebJobChange((api, { todoId, brief }: { todoId: string; brief: string }) => api.ask(todoId, brief));
}

export function useApproveWebJob() {
  return useWebJobChange((api, id: string) => api.approve(id));
}

export function useAnswerWebJob() {
  return useWebJobChange((api, { id, answers }: { id: string; answers: { question: string; answer: string }[] }) => api.answer(id, answers));
}

export function useCarryOnWebJob() {
  return useWebJobChange((api, id: string) => api.carryOn(id));
}

export function useStopWebJob() {
  return useWebJobChange((api, id: string) => api.stop(id));
}

const isForTheSame = (job: WebJob) => (other: WebJob) => (job.chatId ? other.chatId === job.chatId : other.todoId === job.todoId);

function useWebJobChange<Change>(send: (api: WebJobsApi, change: Change) => Promise<WebJob>) {
  const { webJobsApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: Change) => send(webJobsApi, change),
    onSuccess: (changed) =>
      queryClient.setQueryData<WebJobs>(queryKeys.webJobs, (current) =>
        current && { ...current, jobs: [changed, ...current.jobs.filter((job) => !isForTheSame(changed)(job))] }),
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.webJobs }),
  });
}
