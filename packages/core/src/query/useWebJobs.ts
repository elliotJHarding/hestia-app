import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';
import type { WebJob, WebJobPlan, WebJobs, WebJobsApi, WebJobStatus } from './webJobsApi';

const LOOK_EVERY_MS = 4_000;
const LOOK_AT_PLAN_EVERY_MS = 2_000;
const ACTIVE: WebJobStatus[] = ['WAITING', 'WORKING', 'NEEDS_MEMBER'];

export const isWebJobActive = ({ status }: WebJob) => ACTIVE.includes(status);

/** The todos that Hestia does in its browser. While it works on one, this looks again every few seconds. */
export function useWebJobs() {
  const { webJobsApi } = useMealsApi();
  return useQuery<WebJobs>({
    queryKey: queryKeys.webJobs,
    queryFn: () => webJobsApi.list(),
    refetchInterval: ({ state }) => (state.data?.jobs.some(isWebJobActive) ? LOOK_EVERY_MS : false),
  });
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

export function useStopWebJob() {
  return useWebJobChange((api, id: string) => api.stop(id));
}

function useWebJobChange<Change>(send: (api: WebJobsApi, change: Change) => Promise<WebJob>) {
  const { webJobsApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: Change) => send(webJobsApi, change),
    onSuccess: (changed) =>
      queryClient.setQueryData<WebJobs>(queryKeys.webJobs, (current) =>
        current && { ...current, jobs: [changed, ...current.jobs.filter((job) => job.todoId !== changed.todoId)] }),
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.webJobs }),
  });
}
