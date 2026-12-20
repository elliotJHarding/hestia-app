import { useState, type ReactNode } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { isAxiosError } from 'axios';
import {
  useBills,
  useDrawHousePicture,
  useHouse,
  useHouseItems,
  useInsurancePolicies,
  useTodos,
  type Bill,
  type House,
  type HouseItem,
  type HouseItemKind,
  type InsurancePolicy,
  type Todo,
} from '@meals_client/core';
import { billState, money, paymentText } from '../../components/bills/bills';
import { monthOf } from '../../components/cars/carStatus';
import { CoverIcon, PhoneIcon, WarningIcon } from '../../components/cars/icons';
import { GridRow, Section } from '../../components/cars/parts';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { callPhone } from '../../components/hestia/Help';
import { ChevronIcon, FlameMark } from '../../components/hestia/icons';
import { STATUS_INK, StatusMark, type StatusTone } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import {
  applianceDetail,
  checkDetail,
  checkState,
  contactDetail,
  councilTaxText,
  energyText,
  homeLoanOf,
  houseLine,
  housePolicies,
  itemsOf,
  warrantyState,
  type ItemState,
} from '../../components/house/house';
import { HousePicture } from '../../components/house/HousePicture';
import { CheckItemIcon } from '../../components/house/icons';
import { policyState } from '../../components/insurance/policyStatus';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfHouse } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * The House area, as the House mockup: the drawing and what to do when something goes wrong, then what
 * needs a member, what keeps the house safe, the facts about it, what it holds, and who the household calls.
 */
export default function HouseScreen() {
  const { data: house, isLoading, isError, isRefetching, refetch } = useHouse();
  const { data: items, refetch: refetchItems } = useHouseItems();
  const { data: policies } = useInsurancePolicies();
  const { data: bills } = useBills();
  const { data: todos, refetch: refetchTodos } = useTodos();
  const refresh = () => {
    void refetch();
    void refetchItems();
    void refetchTodos();
  };

  return (
    <AreaScreen
      areaKey="house"
      title="House"
      loading={isLoading}
      // The copy kept on the phone still shows when the house does not load.
      error={isError && house === undefined ? { message: 'Could not load the house.', retry: refresh } : undefined}
      onRefresh={refresh}
      refreshing={isRefetching}
      lastChange={newestChange([house?.lastChange, ...(items ?? []).map((item) => item.lastChange)])}
      sourceNote="Hestia keeps this up to date from your emails and chats."
    >
      {house ? <HouseHero house={house} /> : <AddAddress />}
      <HouseTodos todos={todosOfHouse(todos, bills)} items={items} bills={bills} />
      <KeepItSafe checks={itemsOf(items, 'CHECK')} policies={housePolicies(policies)} />
      {house ? <HouseFacts house={house} bills={bills} /> : null}
      <Appliances appliances={itemsOf(items, 'APPLIANCE')} />
      <People contacts={itemsOf(items, 'CONTACT')} />
    </AreaScreen>
  );
}

/** With no house yet: the address starts everything, the drawing included. */
function AddAddress() {
  const router = useRouter();
  return (
    <View style={styles.empty}>
      <HText style={styles.emptyTitle}>Add your address</HText>
      <HText style={styles.emptyText}>
        Hestia then draws the house from Google Street View, and keeps its safety checks and warranties here.
      </HText>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/house/edit')}
        style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
      >
        <HText style={styles.primaryLabel}>Add the address</HText>
      </Pressable>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: 'house' } })}
        style={styles.ask}
      >
        <FlameMark size={14} filled={false} />
        <HText style={styles.link}>Ask Hestia to fill it in</HText>
      </Pressable>
    </View>
  );
}

function HouseHero({ house }: { house: House }) {
  const router = useRouter();
  const line = houseLine(house);
  return (
    <View style={styles.hero}>
      {line ? <HText style={styles.heroLine}>{line}</HText> : null}
      <HousePicture house={house} width={320} />
      <DrawAgain house={house} />
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/house/help')}
        style={({ pressed }) => [styles.somethingWrong, pressed && styles.pressed]}
      >
        <WarningIcon />
        <HText style={styles.somethingWrongLabel}>Something wrong?</HText>
      </Pressable>
    </View>
  );
}

/** Where the drawing came from, and a way to ask for a new one in a chat. */
function DrawAgain({ house }: { house: House }) {
  const router = useRouter();
  const draw = useDrawHousePicture();
  const [error, setError] = useState<string | null>(null);

  const onDraw = async () => {
    setError(null);
    try {
      const { conversationId } = await draw.mutateAsync();
      router.push({ pathname: '/chat/[id]', params: { id: conversationId } });
    } catch (e) {
      setError(problemOf(e, 'Hestia could not start the drawing. Try again.'));
    }
  };

  const source = house.pictureMadeAt
    ? `Drawn from ${house.pictureSource ?? 'Google Street View'}`
    : 'Hestia draws the house from Google Street View.';
  return (
    <View style={styles.drawWrap}>
      <View style={styles.draw}>
        <HText style={styles.drawText}>{source}</HText>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: draw.isPending, disabled: draw.isPending }}
          disabled={draw.isPending}
          onPress={onDraw}
          style={({ pressed }) => [styles.smallButton, (pressed || draw.isPending) && styles.pressed]}
        >
          <HText style={styles.smallButtonLabel}>{house.pictureMadeAt ? 'Draw again' : 'Draw it'}</HText>
        </Pressable>
      </View>
      {error ? <HText accessibilityLiveRegion="polite" style={styles.error}>{error}</HText> : null}
    </View>
  );
}

/** The server explains a refusal in a problem detail, for example that the house has no address. */
function problemOf(e: unknown, fallback: string): string {
  if (isAxiosError(e) && typeof e.response?.data?.detail === 'string') return e.response.data.detail;
  return fallback;
}

/** "Needs you": a todo about an item opens the item; one about the mortgage opens the bill. */
function HouseTodos({ todos, items, bills }: { todos: Todo[]; items: HouseItem[] | undefined; bills: Bill[] | undefined }) {
  const router = useRouter();
  return (
    <NeedsYou
      todos={todos}
      aboutOf={(todo) =>
        items?.find((item) => item.id === todo.houseItemId)?.name ?? bills?.find((bill) => bill.id === todo.billId)?.name ?? null
      }
      openOf={(todo) => {
        if (todo.houseItemId) return () => router.push({ pathname: '/house/item', params: { id: todo.houseItemId! } });
        if (todo.billId) return () => router.push({ pathname: '/bills/[id]', params: { id: todo.billId! } });
        return undefined;
      }}
    />
  );
}

/** The safety checks, then the policies that cover the house, which open in Insurance. */
function KeepItSafe({ checks, policies }: { checks: HouseItem[]; policies: InsurancePolicy[] }) {
  return (
    <Section title="Keep it safe">
      {checks.map((check) => (
        <ItemRow
          key={check.id}
          icon={<CheckItemIcon name={check.name} />}
          title={check.name}
          detail={checkDetail(check)}
          state={checkState(check)}
          href={{ pathname: '/house/item', params: { id: check.id } }}
        />
      ))}
      {policies.map((policy) => {
        const state = policyState(policy);
        return (
          <ItemRow
            key={policy.id}
            icon={<CoverIcon size={18} color={hestia.colors.stone} />}
            title={policy.name}
            detail={[policy.provider, 'in Insurance'].filter(Boolean).join(' · ')}
            state={{ tone: state.tone, text: state.text }}
            href={{ pathname: '/insurance/[id]', params: { id: policy.id } }}
          />
        );
      })}
      <AddRow label="Add a safety check" kind="CHECK" />
    </Section>
  );
}

/** The house facts. The mortgage, or the rent, comes from Bills and opens there. */
function HouseFacts({ house, bills }: { house: House; bills: Bill[] | undefined }) {
  const router = useRouter();
  const loan = homeLoanOf(bills);
  const loanState = loan ? billState(loan) : null;
  const loanLine = loan
    ? [
        loan.provider,
        loan.amount !== null ? `${money(loan.amount)} a month` : null,
        loan.kind === 'MORTGAGE' && loan.contractEndsOn ? `fixed to ${monthOf(loan.contractEndsOn)}` : null,
      ]
        .filter(Boolean)
        .join(' · ') || paymentText(loan)
    : null;
  const tenure = house.tenure === 'OWNED' ? 'Owned' : house.tenure === 'RENTED' ? 'Rented' : 'Moved in';

  return (
    <Section title="The house">
      {house.propertyType ? <GridRow label="Type">{house.propertyType}</GridRow> : null}
      {house.since || house.tenure ? (
        <GridRow label={tenure}>{house.since ? `Since ${monthOf(house.since)}` : '–'}</GridRow>
      ) : null}
      {loan ? (
        <GridRow label={loan.kind === 'MORTGAGE' ? 'Mortgage' : 'Rent'}>
          <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/bills/[id]', params: { id: loan.id } })}>
            <HText style={[styles.value, (loanState?.tone === 'soon' || loanState?.tone === 'problem') && { color: STATUS_INK[loanState.tone] }]}>
              {loanLine ?? loan.name}
            </HText>
          </Pressable>
        </GridRow>
      ) : null}
      {councilTaxText(house) ? <GridRow label="Council tax">{councilTaxText(house)!}</GridRow> : null}
      {energyText(house) ? <GridRow label="Energy rating">{energyText(house)!}</GridRow> : null}
      {house.heating ? <GridRow label="Heating">{house.heating}</GridRow> : null}
      {house.postcode ? <GridRow label="Postcode">{house.postcode}</GridRow> : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/house/edit')}
        style={({ pressed }) => [styles.addRow, pressed && styles.pressed]}
      >
        <HText style={styles.link}>Edit the house</HText>
      </Pressable>
    </Section>
  );
}

function Appliances({ appliances }: { appliances: HouseItem[] }) {
  return (
    <Section title="Appliances and warranties">
      {appliances.map((appliance) => (
        <ItemRow
          key={appliance.id}
          title={appliance.name}
          detail={applianceDetail(appliance)}
          state={warrantyState(appliance)}
          // An ended warranty is not a problem: plain words, no mark.
          plain={(appliance.state.days ?? 0) < 0}
          href={{ pathname: '/house/item', params: { id: appliance.id } }}
        />
      ))}
      <AddRow label="Add an appliance" kind="APPLIANCE" />
    </Section>
  );
}

/** The tradespeople the household used. A tap on the phone calls them; a tap on the row edits them. */
function People({ contacts }: { contacts: HouseItem[] }) {
  const router = useRouter();
  return (
    <Section title="People we use">
      {contacts.map((contact) => {
        const title = [contact.name, contact.detail].filter(Boolean).join(' · ');
        const detail = contactDetail(contact);
        return (
          <View key={contact.id} style={styles.row}>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/house/item', params: { id: contact.id } })}
              style={({ pressed }) => [styles.rowText, pressed && styles.pressed]}
            >
              <HText style={styles.rowTitle} numberOfLines={1}>{title}</HText>
              {detail ? <HText style={styles.rowDetail} numberOfLines={1}>{detail}</HText> : null}
            </Pressable>
            {contact.phone ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Call ${title}, ${contact.phone}`}
                onPress={() => callPhone(contact.phone!)}
                style={({ pressed }) => [styles.call, pressed && styles.pressed]}
              >
                <PhoneIcon size={18} color={hestia.colors.ink} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
      <AddRow label="Add someone" kind="CONTACT" />
    </Section>
  );
}

/** One row of a section: an icon, a name and a line under it, and its state. Only a problem or a near date has colour. */
function ItemRow({
  icon, title, detail, state, plain, href,
}: {
  icon?: ReactNode;
  title: string;
  detail: string | null;
  state: ItemState | null;
  plain?: boolean;
  href: Href;
}) {
  const router = useRouter();
  const tone: StatusTone = state?.tone ?? 'unknown';
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[title, state?.text].filter(Boolean).join(', ')}
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon ? <View style={styles.rowIcon}>{icon}</View> : null}
      <View style={styles.rowText}>
        <HText style={styles.rowTitle} numberOfLines={1}>{title}</HText>
        {detail ? <HText style={styles.rowDetail} numberOfLines={1}>{detail}</HText> : null}
      </View>
      {state ? (
        <View style={styles.rowState}>
          {plain ? null : <StatusMark tone={tone} size={12} />}
          <HText style={[styles.rowStateText, tone !== 'ok' && !plain && { color: STATUS_INK[tone] }]}>{state.text}</HText>
        </View>
      ) : null}
      <ChevronIcon size={14} color={hestia.colors.stoneLight} />
    </Pressable>
  );
}

function AddRow({ label, kind }: { label: string; kind: HouseItemKind }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/house/item', params: { kind } })}
      style={({ pressed }) => [styles.addRow, pressed && styles.pressed]}
    >
      <HText style={styles.link}>{label}</HText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  empty: {
    gap: hestia.spacing.sm,
    padding: 14,
    backgroundColor: hestia.colors.surface,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
  },
  emptyTitle: { fontFamily: hestia.fonts.semiBold, fontSize: 16 },
  emptyText: { fontSize: 14, lineHeight: 20, color: hestia.colors.muted },
  primary: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.ember,
  },
  primaryLabel: { fontFamily: hestia.fonts.bold, fontSize: 14, color: hestia.colors.surface },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  hero: { alignItems: 'center', gap: 6 },
  heroLine: { alignSelf: 'flex-start', fontSize: 13, color: hestia.colors.muted },
  drawWrap: { alignSelf: 'stretch', gap: 6 },
  draw: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  drawText: { flexShrink: 1, fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  smallButton: {
    minHeight: 32,
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.surface,
  },
  smallButtonLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 12 },
  error: { fontSize: 13, textAlign: 'center', color: hestia.colors.emberInk },
  somethingWrong: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    marginTop: 6,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.surface,
  },
  somethingWrongLabel: { fontFamily: hestia.fonts.bold, fontSize: 15 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  rowIcon: { width: 20, alignItems: 'center' },
  rowText: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 14 },
  rowDetail: { fontSize: 12, color: hestia.colors.muted },
  rowState: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '45%' },
  rowStateText: { flexShrink: 1, fontSize: 12, color: hestia.colors.muted },
  call: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  addRow: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  value: { fontSize: 14 },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  pressed: { opacity: 0.7 },
});
