import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CalendarDecision, CalendarManagement, CalendarProposal } from './calendarManagementApi';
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
    },
  });
}
