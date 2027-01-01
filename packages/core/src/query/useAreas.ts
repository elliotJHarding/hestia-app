import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type {
  Bill,
  BillInput,
  CalendarWeek,
  CustomArea,
  CustomAreaSummary,
  House,
  HouseInput,
  HouseItem,
  HouseItemInput,
  InsurancePolicy,
  InsurancePolicyInput,
  Logo,
  MeterReading,
  MeterReadingInput,
  HouseholdMember,
  Todo,
  TodoInput,
  Trip,
  TripInput,
  UpcomingDate,
  Vehicle,
  VehicleInput,
} from './areasApi';
import { queryKeys } from './keys';
import { useMealsApi } from './provider';

/** How far ahead the dashboards look for upcoming dates. */
export const DEFAULT_UPCOMING_DAYS = 90;

export function useVehicles() {
  const { areasApi } = useMealsApi();
  return useQuery<Vehicle[]>({ queryKey: queryKeys.areas.vehicles, queryFn: () => areasApi.listVehicles() });
}

export function useInsurancePolicies() {
  const { areasApi } = useMealsApi();
  return useQuery<InsurancePolicy[]>({ queryKey: queryKeys.areas.policies, queryFn: () => areasApi.listPolicies() });
}

/** The household's one todo list: Home shows all of it, and each area filters it. */
export function useTodos() {
  const { areasApi } = useMealsApi();
  return useQuery<Todo[]>({ queryKey: queryKeys.areas.todos, queryFn: () => areasApi.listTodos() });
}

/** Adds a todo, or with an id changes one. */
export function useSaveTodo() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<Todo, unknown, { id?: string; input: TodoInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.changeTodo(id, input) : areasApi.addTodo(input)),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

/** The people of the household, the caller first. */
export function useHouseholdMembers() {
  const { areasApi } = useMealsApi();
  return useQuery<HouseholdMember[]>({ queryKey: queryKeys.areas.members, queryFn: () => areasApi.listMembers() });
}

/** Says who does a todo. The choice shows at once, and goes back if the server refuses it. */
export function useAssignTodo() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<Todo, unknown, { id: string; member: HouseholdMember | null }, { before?: Todo[] }>({
    mutationFn: ({ id, member }) => areasApi.assignTodo(id, member?.id ?? null),
    onMutate: async ({ id, member }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.areas.todos });
      const before = queryClient.getQueryData<Todo[]>(queryKeys.areas.todos);
      queryClient.setQueryData<Todo[]>(queryKeys.areas.todos, (todos) =>
        todos?.map((todo) => (todo.id === id ? { ...todo, assignee: member } : todo)),
      );
      return { before };
    },
    onError: (_error, _choice, context) => queryClient.setQueryData(queryKeys.areas.todos, context?.before),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: queryKeys.areas.todos }),
  });
}

/** Done, open again, or remove a todo. A PAYMENT todo that closes makes its policy paid. */
export function useTodoAction() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<unknown, unknown, { id: string; action: 'done' | 'reopen' | 'remove' }>({
    mutationFn: ({ id, action }) =>
      action === 'done' ? areasApi.todoDone(id) : action === 'reopen' ? areasApi.reopenTodo(id) : areasApi.removeTodo(id),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

export function useCustomAreas() {
  const { areasApi } = useMealsApi();
  return useQuery<CustomAreaSummary[]>({ queryKey: queryKeys.areas.custom, queryFn: () => areasApi.listCustomAreas() });
}

export function useCustomArea(key: string | undefined) {
  const { areasApi } = useMealsApi();
  return useQuery<CustomArea>({
    queryKey: queryKeys.areas.customArea(key ?? ''),
    queryFn: () => areasApi.getCustomArea(key!),
    enabled: Boolean(key),
  });
}

export function useUpcomingDates(days = DEFAULT_UPCOMING_DAYS) {
  const { areasApi } = useMealsApi();
  return useQuery<UpcomingDate[]>({ queryKey: queryKeys.areas.upcomingFor(days), queryFn: () => areasApi.upcomingDates(days) });
}

export function useCalendarWeek() {
  const { areasApi } = useMealsApi();
  return useQuery<CalendarWeek>({ queryKey: queryKeys.areas.calendarWeek, queryFn: () => areasApi.calendarWeek() });
}

/**
 * A car, a policy, a house item, a bill, a trip or a todo changed. Each feeds the upcoming dates, the todos that
 * Hestia makes from dates, and the statuses of the others (a car shows its policy; an open PAYMENT todo
 * makes a policy or a bill unpaid), so all of them refresh.
 */
function invalidateDatedAreas(queryClient: QueryClient) {
  for (const queryKey of [
    queryKeys.areas.vehicles,
    queryKeys.areas.policies,
    queryKeys.areas.houseItems,
    queryKeys.areas.bills,
    queryKeys.areas.trips,
    queryKeys.areas.upcoming,
    queryKeys.areas.todos,
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

/** Saves a vehicle: no id creates one. */
export function useSaveVehicle() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<Vehicle, unknown, { id?: string; input: VehicleInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.updateVehicle(id, input) : areasApi.createVehicle(input)),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

export function useDeleteVehicle() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => areasApi.deleteVehicle(id),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

/**
 * The car's picture as a data URI, or nothing while the car has none. A new picture has a new pictureMadeAt,
 * so it has its own cache entry, and an old picture never changes.
 */
export function useVehiclePicture(vehicle: Pick<Vehicle, 'id' | 'pictureMadeAt'>) {
  const { areasApi } = useMealsApi();
  return useQuery({
    queryKey: ['vehiclePicture', vehicle.id, vehicle.pictureMadeAt],
    queryFn: () => areasApi.vehiclePicture(vehicle),
    enabled: Boolean(vehicle.pictureMadeAt),
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
  });
}

/**
 * Asks Hestia to draw the car again, in a new chat. The new picture comes later, so the
 * cars refresh when the member comes back to them, not here.
 */
export function useDrawVehiclePicture() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<{ conversationId: string }, unknown, string>({
    mutationFn: (vehicleId) => areasApi.drawVehiclePicture(vehicleId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations }),
  });
}

/** Saves a policy: no id creates one. */
export function useSaveInsurancePolicy() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<InsurancePolicy, unknown, { id?: string; input: InsurancePolicyInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.updatePolicy(id, input) : areasApi.createPolicy(input)),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

export function useDeleteInsurancePolicy() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => areasApi.deletePolicy(id),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

/** The household's house: null until a member or Hestia saves it. */
export function useHouse() {
  const { areasApi } = useMealsApi();
  return useQuery<House | null>({ queryKey: queryKeys.areas.house, queryFn: () => areasApi.getHouse() });
}

/** Saves the house. A new address starts a drawing, which comes later in a chat. */
export function useSaveHouse() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<House, unknown, HouseInput>({
    mutationFn: (input) => areasApi.saveHouse(input),
    onSuccess: (house) => {
      queryClient.setQueryData(queryKeys.areas.house, house);
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
    },
  });
}

/**
 * The house as it looks today, as a data URI: its look, or else its own drawing. Nothing while it has none.
 * Each drawing has its own cache entry.
 */
export function useHousePicture(house: Pick<House, 'pictureMadeAt' | 'look'> | null | undefined) {
  const { areasApi } = useMealsApi();
  const pictureMadeAt = house?.pictureMadeAt ?? null;
  const look = house?.look ?? null;
  return useQuery({
    queryKey: look ? ['houseLookPicture', look.madeAt] : ['housePicture', pictureMadeAt],
    queryFn: () => (look ? areasApi.houseLookPicture(look) : areasApi.housePicture({ pictureMadeAt })),
    enabled: Boolean(look ?? pictureMadeAt),
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
  });
}

/** Asks Hestia to draw the house again, in a new chat, as useDrawVehiclePicture. */
export function useDrawHousePicture() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<{ conversationId: string }, unknown, void>({
    mutationFn: () => areasApi.drawHousePicture(),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations }),
  });
}

/** Asks Hestia to dress the house up, for example for Christmas, in a new chat. */
export function useDrawHouseLook() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<{ conversationId: string }, unknown, string>({
    mutationFn: (look) => areasApi.drawHouseLook(look),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations }),
  });
}

/** Takes the look off, so that the house shows its own drawing again. */
export function useTakeOffHouseLook() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, void>({
    mutationFn: () => areasApi.takeOffHouseLook(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.areas.house }),
  });
}

export function useHouseItems() {
  const { areasApi } = useMealsApi();
  return useQuery<HouseItem[]>({ queryKey: queryKeys.areas.houseItems, queryFn: () => areasApi.listHouseItems() });
}

/** Saves a house item: no id creates one. */
export function useSaveHouseItem() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<HouseItem, unknown, { id?: string; input: HouseItemInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.updateHouseItem(id, input) : areasApi.createHouseItem(input)),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

export function useDeleteHouseItem() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => areasApi.deleteHouseItem(id),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

export function useBills() {
  const { areasApi } = useMealsApi();
  return useQuery<Bill[]>({ queryKey: queryKeys.areas.bills, queryFn: () => areasApi.listBills() });
}

/** Saves a bill: no id creates one. */
export function useSaveBill() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<Bill, unknown, { id?: string; input: BillInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.updateBill(id, input) : areasApi.createBill(input)),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

export function useDeleteBill() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => areasApi.deleteBill(id),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

/** A bill's meter readings, newest first. Only ENERGY and WATER bills have them. */
export function useMeterReadings(billId: string | undefined, enabled = true) {
  const { areasApi } = useMealsApi();
  return useQuery<MeterReading[]>({
    queryKey: queryKeys.areas.meterReadings(billId ?? ''),
    queryFn: () => areasApi.listMeterReadings(billId!),
    enabled: Boolean(billId) && enabled,
  });
}

/** Adds a reading. A METER_READING todo can close with it, so the todos refresh too. */
export function useAddMeterReading(billId: string) {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<MeterReading, unknown, MeterReadingInput>({
    mutationFn: (input) => areasApi.addMeterReading(billId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.meterReadings(billId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.todos });
    },
  });
}

export function useDeleteMeterReading(billId: string) {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (readingId) => areasApi.deleteMeterReading(billId, readingId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.areas.meterReadings(billId) }),
  });
}

const normalised = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * A logo matches its own name, and a longer text that starts with it: "Bosch" matches "Bosch WAN28281GB".
 * The longest name wins. The server has the same rule, in LogoService.
 */
function logoFor(logos: Logo[] | undefined, text: string | null | undefined): Logo | null {
  if (!text) return null;
  return (logos ?? [])
    .filter((logo) => `${normalised(text)} `.startsWith(`${normalised(logo.name)} `))
    .reduce<Logo | null>((best, logo) => (!best || logo.name.length > best.name.length ? logo : best), null);
}

/** The logo of a provider, a lender or an appliance's make, as a data URI, or nothing when Hestia has none. */
export function useLogo(name: string | null | undefined) {
  const { areasApi } = useMealsApi();
  const { data: logos } = useQuery<Logo[]>({ queryKey: queryKeys.areas.logos, queryFn: () => areasApi.listLogos() });
  const logo = logoFor(logos, name);
  return useQuery({
    queryKey: ['logoImage', logo?.id, logo?.savedAt],
    queryFn: () => areasApi.logoImage(logo!),
    enabled: Boolean(logo),
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
  });
}

/** The two edits a member makes to an agent-made area. Each returns the whole area. */
export function useEditCustomArea(key: string) {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  const onSuccess = (area: CustomArea) => {
    queryClient.setQueryData(queryKeys.areas.customArea(key), area);
    void queryClient.invalidateQueries({ queryKey: queryKeys.areas.upcoming });
  };
  const setNotes = useMutation<CustomArea, unknown, { blockId: string; text: string }>({
    mutationFn: ({ blockId, text }) => areasApi.setNotes(key, blockId, text),
    onSuccess,
  });
  const setItemDone = useMutation<CustomArea, unknown, { blockId: string; itemId: string; done: boolean }>({
    mutationFn: ({ blockId, itemId, done }) => areasApi.setItemDone(key, blockId, itemId, done),
    onSuccess,
  });
  return { setNotes, setItemDone };
}

export function useDeleteCustomArea() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (key) => areasApi.deleteCustomArea(key),
    onSuccess: (_, key) => {
      queryClient.removeQueries({ queryKey: queryKeys.areas.customArea(key) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.custom });
      void queryClient.invalidateQueries({ queryKey: queryKeys.areas.upcoming });
    },
  });
}

export function useTrips() {
  const { areasApi } = useMealsApi();
  return useQuery<Trip[]>({ queryKey: queryKeys.areas.trips, queryFn: () => areasApi.listTrips() });
}

/** Saves a trip: no id creates one. */
export function useSaveTrip() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<Trip, unknown, { id?: string; input: TripInput }>({
    mutationFn: ({ id, input }) => (id ? areasApi.updateTrip(id, input) : areasApi.createTrip(input)),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

export function useDeleteTrip() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => areasApi.deleteTrip(id),
    onSuccess: () => invalidateDatedAreas(queryClient),
  });
}

/** The drawing of the trip's place as a data URI, or nothing while it has none. Cached as useVehiclePicture. */
export function useTripPicture(trip: Pick<Trip, 'id' | 'pictureMadeAt'>) {
  const { areasApi } = useMealsApi();
  return useQuery({
    queryKey: ['tripPicture', trip.id, trip.pictureMadeAt],
    queryFn: () => areasApi.tripPicture(trip),
    enabled: Boolean(trip.pictureMadeAt),
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
  });
}

/** Asks Hestia to draw the trip's place, in a new chat. The drawing comes later, as with useDrawVehiclePicture. */
export function useDrawTripPicture() {
  const { areasApi } = useMealsApi();
  const queryClient = useQueryClient();
  return useMutation<{ conversationId: string }, unknown, string>({
    mutationFn: (tripId) => areasApi.drawTripPicture(tripId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations }),
  });
}

/** A member's photo in an agent-made area, as a data URI. A picture never changes. */
export function useAreaPicture(id: string | null) {
  const { areasApi } = useMealsApi();
  return useQuery({
    queryKey: ['areaPicture', id],
    queryFn: () => areasApi.areaPicture(id!),
    enabled: Boolean(id),
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
  });
}
