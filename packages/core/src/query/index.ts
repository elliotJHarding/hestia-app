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
  useAskAboutTodo,
  useTodoChat,
  useSendChatMessage,
  useChatPicture,
} from './useChat';
export type {
  ChatApi,
  ChatAuthor,
  ChatMessageStatus,
  ChatMessage,
  ChatConversation,
  ChatConversationSummary,
  OutgoingMessage,
  OutgoingPicture,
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
  useTrips,
  useSaveTrip,
  useDeleteTrip,
  useTripPicture,
  useDrawTripPicture,
  useAreaPicture,
  useVehiclePicture,
  useSaveInsurancePolicy,
  useDeleteInsurancePolicy,
  useHouse,
  useSaveHouse,
  useHousePicture,
  useDrawHousePicture,
  useDrawHouseLook,
  useTakeOffHouseLook,
  useHouseItems,
  useSaveHouseItem,
  useDeleteHouseItem,
  useBills,
  useSaveBill,
  useDeleteBill,
  useMeterReadings,
  useAddMeterReading,
  useDeleteMeterReading,
  useLogo,
  useTodos,
  useSaveTodo,
  useTodoAction,
  useAssignTodo,
  useHouseholdMembers,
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
  HouseholdMember,
  TodoKind,
  VehicleInput,
  Vehicle,
  PolicyKind,
  PolicyStatus,
  PremiumFrequency,
  InsurancePolicyInput,
  InsurancePolicy,
  HouseInput,
  House,
  HouseLook,
  HouseItemKind,
  HouseItemInput,
  HouseItem,
  BillKind,
  BillFrequency,
  PaymentMethod,
  BillInput,
  Bill,
  MeterReadingInput,
  MeterReading,
  Logo,
  UpcomingDate,
  AreaLead,
  AreaRow,
  AreaStage,
  BookingKind,
  BookingState,
  BookingStatus,
  Trip,
  TripBooking,
  TripInput,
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
  useConnectOutlook,
  useDisconnectMail,
  useStartOutlookConsent,
  useMailAccessLog,
  useMailConnection,
  useMailTriages,
  useMailWatch,
  useSetMailWatch,
} from './useMail';
export type {
  GoogleAuthCode,
  MailAccess,
  MailAccessKind,
  MailApi,
  MailConnection,
  MailProvider,
  OutlookConsent,
  OutlookReturnTo,
  MailTriage,
  MailTriageStatus,
  MailWatch,
} from './mailApi';
export type { PushApi } from './pushApi';
export {
  useCalendarManagement,
  useChangeCalendarNote,
  useCalendarProposals,
  useConnectCalendar,
  useDecideCalendarProposal,
  useComingUp,
  useHideEventTitle,
} from './useCalendarManagement';
export type {
  CalendarDecision,
  CalendarEventTime,
  CalendarManagement,
  CalendarManagementApi,
  CalendarNote,
  CalendarNoteChange,
  CalendarProposal,
  CalendarUse,
  ComingUp,
  ComingUpEvent,
  EventCalendar,
} from './calendarManagementApi';
export { useAnswerQuestion, useEndQuestion, useQuestions } from './useQuestions';
export type { Question, QuestionKind, QuestionsApi, QuestionStatus, QuickAnswer } from './questionsApi';
export { isWebJobActive, useApproveWebJob, useAnswerWebJob, useAskForWebJob, useCarryOnWebJob, useChatJob, useStopWebJob, useWebJobPlan, useWebJobs } from './useWebJobs';
export type { JobQuestion, SignedRequest, WebJob, WebJobPlan, WebJobs, WebJobsApi, WebJobStatus } from './webJobsApi';
export { useAnswerFollowUp, useBrief, useCloseBrief, useEndFollowUp, useFollowUps } from './useReview';
export type { Brief, BriefLine, FollowUp, FollowUpStatus, ReviewApi } from './reviewApi';
export { useAcceptPreference, useCorrectPreference, usePreferences, useRemovePreference } from './usePreferences';
export type { Preference, PreferencesApi, PreferenceStatus } from './preferencesApi';
export { useConfirmFact, useFacts, useRemoveFact } from './useFacts';
export type { FactsApi, HouseholdFact } from './factsApi';
export { useDiscoveryStatus, useStartDiscovery } from './useDiscovery';
export { isDiscoveryRunning } from './discoveryApi';
export type { DiscoveryApi, DiscoveryStatus, DiscoveryStep, DiscoveryStepStatus } from './discoveryApi';
export {
  useAcceptInvite,
  useFinishWelcome,
  useHouseholdStatus,
  useInvitePreview,
  useInviteToHousehold,
  useOpenHousehold,
} from './useHousehold';
export {
  useAgentConnection,
  useAgentKeys,
  useCheckAgent,
  useDisconnectAgent,
  useSaveAgentAddress,
  useStartAgentPairing,
} from './useAgent';
export type { AgentApi, AgentCheck, AgentCheckResult, AgentConnection, AgentKeys, AgentPairing, AgentState } from './agentApi';
export type { HouseholdApi, HouseholdStatus, InviteLink, InvitePreview } from './householdApi';
