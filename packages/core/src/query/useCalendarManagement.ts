import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CalendarDecision, CalendarManagement, CalendarProposal, ComingUp } from './calendarManagementApi';
import type { GoogleAuthCode } from './mailApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

export function useCalendarManagement() {
  const { calendarManagementApi } = useMealsApi();
  return useQuery<CalendarManagement>({
    queryKey: queryKeys.calendar.management,
    queryFn: () => calendarManagementApi.management(),
  });
}

/** Takes a Google auth code with the calendar.events scope. Hestia then looks at the calendars in a new chat. */
export function useConnectCalendar() {
  const { calendarManagementApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: GoogleAuthCode) => calendarManagementApi.connect(code),
    onSuccess: (management) => {
      queryClient.setQueryData(queryKeys.calendar.management, management);
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.authorized });
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}

/** The changes to members' own events that wait for approval. */
export function useCalendarProposals() {
  const { calendarManagementApi } = useMealsApi();
  return useQuery<CalendarProposal[]>({
    queryKey: queryKeys.calendar.proposals,
    queryFn: () => calendarManagementApi.proposals(),
  });
}

export function useDecideCalendarProposal() {
  const { calendarManagementApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: CalendarDecision }) => calendarManagementApi.decide(id, decision),
    // Also after a failure: the event can have changed since, and then the proposal no longer waits.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.proposals });
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.calendarWeek });
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.comingUp });
    },
  });
}

/** Every event of the next two weeks. The notable ones are what is coming up. */
export function useComingUp() {
  const { calendarManagementApi } = useMealsApi();
  return useQuery<ComingUp>({
    queryKey: queryKeys.calendar.comingUp,
    queryFn: () => calendarManagementApi.comingUp(),
  });
}

export function useHideEventTitle() {
  const { calendarManagementApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ title, hidden }: { title: string; hidden: boolean }) => calendarManagementApi.setTitleHidden(title, hidden),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.calendar.comingUp }),
  });
}
