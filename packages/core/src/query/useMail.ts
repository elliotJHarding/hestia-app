import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GoogleAuthCode, MailAccess, MailConnection, MailTriage, MailWatch, OutlookConsent, OutlookReturnTo } from './mailApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

export function useMailConnection() {
  const { mailApi } = useMealsApi();
  return useQuery<MailConnection>({ queryKey: queryKeys.mail.connection, queryFn: () => mailApi.connection() });
}

export function useMailAccessLog(enabled: boolean) {
  const { mailApi } = useMealsApi();
  return useQuery<MailAccess[]>({ queryKey: queryKeys.mail.access, queryFn: () => mailApi.accessLog(), enabled });
}

export function useMailWatch(enabled: boolean) {
  const { mailApi } = useMealsApi();
  return useQuery<MailWatch>({ queryKey: queryKeys.mail.watch, queryFn: () => mailApi.watch(), enabled });
}

export function useSetMailWatch() {
  const { mailApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (on: boolean) => mailApi.setWatch(on),
    onSuccess: (watch) => queryClient.setQueryData(queryKeys.mail.watch, watch),
  });
}

export function useMailTriages(enabled: boolean) {
  const { mailApi } = useMealsApi();
  return useQuery<MailTriage[]>({ queryKey: queryKeys.mail.triages, queryFn: () => mailApi.triages(), enabled });
}

/** Takes a Google auth code with the mail scope. */
export function useConnectMail() {
  const { mailApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: GoogleAuthCode) => mailApi.connect(code),
    onSuccess: (connection) => {
      queryClient.setQueryData(queryKeys.mail.connection, connection);
      void queryClient.invalidateQueries({ queryKey: queryKeys.mail.watch });
      // The new grant replaces the stored Google token, so the calendar status can change too.
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.authorized });
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.management });
    },
  });
}

/** Gives the URL of Microsoft's consent page. */
export function useStartOutlookConsent() {
  const { mailApi } = useMealsApi();
  return useMutation({ mutationFn: (returnTo: OutlookReturnTo) => mailApi.startOutlookConsent(returnTo) });
}

/** Takes what the browser brings back from Microsoft's consent page. */
export function useConnectOutlook() {
  const { mailApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (consent: OutlookConsent) => mailApi.connectOutlook(consent),
    onSuccess: (connection) => {
      queryClient.setQueryData(queryKeys.mail.connection, connection);
      void queryClient.invalidateQueries({ queryKey: queryKeys.mail.watch });
    },
  });
}

/** For Gmail, disconnect ends the whole Google grant, so the calendar link ends too. */
export function useDisconnectMail() {
  const { mailApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => mailApi.disconnect(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.mail.connection });
      void queryClient.invalidateQueries({ queryKey: queryKeys.mail.watch });
      void queryClient.invalidateQueries({ queryKey: queryKeys.mail.triages });
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.authorized });
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.list });
      void queryClient.invalidateQueries({ queryKey: queryKeys.calendar.management });
    },
  });
}
