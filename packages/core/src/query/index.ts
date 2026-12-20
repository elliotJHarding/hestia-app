// Server-state layer for the shared core: an injectable api-client seam, a
// QueryClient factory + provider, and the TanStack Query hooks that back every
// read/write. Rendering-agnostic (no DOM / react-dom imports) so web and native
// consume the same hooks against their own platform-built api client.

export {
  createMealsApi,
  formatDate,
  asApiDate,
  type ApiClientConfig,
  type MealsApiBundle,
} from './api-client';
export { queryKeys } from './keys';
export {
  createQueryClient,
  MealsApiProvider,
  useMealsApi,
} from './provider';

export {
  useWeekPlans,
  useWeekPlansQuery,
  useSavePlan,
  invalidateWeek,
  type SaveState,
} from './useWeekPlans';
export { useMeals } from './useMeals';
export {
  useReceipts,
  useIngestReceipt,
  ingestErrorMessage,
  IngestReceiptRequestFormatEnum,
  type UploadState,
  type IngestReceiptInput,
} from './useReceipts';
export {
  useFamilyGroup,
  useCreateFamilyGroup,
  useJoinFamilyGroup,
} from './useFamilyGroup';
export {
  useCalendarAuthorized,
  useCalendars,
  useCalendarEvents,
  useUpdateActiveCalendars,
  useLinkCalendar,
  useCalendarAuthUrl,
  sortCalendarEvents,
  eventsForDay,
} from './useCalendar';
export {
  useChatConversations,
  useChatConversation,
  useStartChat,
  useSendChatMessage,
} from './useChat';
export type {
  ChatApi,
  ChatAuthor,
  ChatMessageStatus,
  ChatMessage,
  ChatConversation,
  ChatConversationSummary,
} from './chatApi';
export {
  useVehicles,
  useInsurancePolicies,
  useCustomAreas,
  useCustomArea,
  useUpcomingDates,
  useCalendarWeek,
  useSaveVehicle,
  useDeleteVehicle,
  useDrawVehiclePicture,
  useVehiclePicture,
  useSaveInsurancePolicy,
  useDeleteInsurancePolicy,
  useTodos,
  useSaveTodo,
  useTodoAction,
  useEditCustomArea,
  useDeleteCustomArea,
  DEFAULT_UPCOMING_DAYS,
} from './useAreas';
export type {
  AreasApi,
  ChangeSource,
  DateSource,
  FinanceKind,
  CarFinance,
  ServiceRecord,
  BreakdownCover,
  CarStatuses,
  StatusView,
  Todo,
  TodoInput,
  TodoKind,
  VehicleInput,
  Vehicle,
  PolicyKind,
  PolicyStatus,
  PremiumFrequency,
  InsurancePolicyInput,
  InsurancePolicy,
  UpcomingDate,
  CalendarWeekEvent,
  CalendarWeek,
  AreaIconName,
  AreaBlock,
  AreaCard,
  CustomArea,
  CustomAreaSummary,
} from './areasApi';
export {
  useConnectMail,
  useDisconnectMail,
  useMailAccessLog,
  useMailConnection,
} from './useMail';
export type { MailAccess, MailAccessKind, MailApi, MailConnection } from './mailApi';
export type { PushApi } from './pushApi';
export { useDiscoveryStatus, useStartDiscovery } from './useDiscovery';
export type { DiscoveryApi, DiscoveryStatus } from './discoveryApi';
