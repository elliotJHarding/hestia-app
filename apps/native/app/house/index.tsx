import { useState } from 'react';
import { useRouter } from 'expo-router';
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
  type InsurancePolicy,
  type Todo,
} from '@meals_client/core';
import { BillIcon } from '../../components/bills/BillIcon';
import { amountText, billState } from '../../components/bills/bills';
import { monthOf } from '../../components/cars/carStatus';
import { PersonIcon, PhoneIcon, WarningIcon } from '../../components/cars/icons';
import { AreaScreen, newestChange } from '../../components/hestia/AreaScreen';
import { callPhone } from '../../components/hestia/Help';
import { FlameMark } from '../../components/hestia/icons';
import { Card, FactRow, LinkRow, Mark, Row, type RowProps } from '../../components/hestia/Row';
import { HText } from '../../components/hestia/Text';
import {
  applianceDetail,
  checkDetail,
  checkState,
  contactDetail,
  energyText,
  homeLoanOf,
  houseLine,
  housePolicies,
  itemsOf,
  warrantyState,
  type ItemState,
} from '../../components/house/house';
import { HousePicture } from '../../components/house/HousePicture';
import { ApplianceIcon, CheckItemIcon } from '../../components/house/icons';
import { PolicyIcon } from '../../components/insurance/PolicyIcon';
import { policyState } from '../../components/insurance/policyStatus';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfHouse } from '../../components/todos/todos';
import { hestia } from '../../theme/hestia';

/**
 * The House area: the drawing and what to do when something goes wrong, then what
 * needs a member, what keeps the house safe, the facts about it, what it holds, and who the household calls.
 */
export default function HouseScreen() {
  const router = useRouter();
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
      action={house ? { label: 'Add to the house', onPress: () => router.push('/house/item') } : undefined}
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
  const router = useRouter();
  if (checks.length + policies.length === 0) return null;
  return (
    <Card label="Safety checks and cover">
      {checks.map((check) => (
        <ItemRow
          key={check.id}
          item={check}
          mark={<Mark icon={<CheckItemIcon size={20} name={check.name} />} />}
          detail={checkDetail(check)}
          state={checkState(check)}
        />
      ))}
      {policies.map((policy) => {
        const state = policyState(policy);
        return (
          <Row
            key={policy.id}
            mark={<Mark logo={policy.provider} icon={<PolicyIcon kind={policy.kind} />} />}
            title={policy.name}
            detail={policy.provider}
            state={state.text}
            tone={state.tone}
            onPress={() => router.push({ pathname: '/insurance/[id]', params: { id: policy.id } })}
          />
        );
      })}
    </Card>
  );
}

/** The house facts. The mortgage, or the rent, comes from Bills and opens there. */
function HouseFacts({ house, bills }: { house: House; bills: Bill[] | undefined }) {
  const router = useRouter();
  const loan = homeLoanOf(bills);
  const tenure = house.tenure === 'OWNED' ? 'Owned' : house.tenure === 'RENTED' ? 'Rented' : null;
  return (
    <Card label="About the house">
      {loan ? <LoanRow loan={loan} /> : null}
      {house.councilTaxBand || house.council ? (
        <Row
          mark={<Mark logo={house.council} icon={<BillIcon kind="COUNCIL_TAX" />} />}
          title={house.councilTaxBand ? `Council tax band ${house.councilTaxBand}` : 'Council'}
          detail={house.council}
        />
      ) : null}
      {house.propertyType ? <FactRow label="Property type">{house.propertyType}</FactRow> : null}
      {house.since ? <FactRow label={tenure ? `${tenure} since` : 'Moved in'}>{monthOf(house.since)}</FactRow> : null}
      {tenure && !house.since ? <FactRow label="Owned or rented">{tenure}</FactRow> : null}
      {energyText(house) ? <FactRow label="Energy rating">{energyText(house)!}</FactRow> : null}
      {house.heating ? <FactRow label="Heating">{house.heating}</FactRow> : null}
      {house.postcode ? <FactRow label="Postcode">{house.postcode}</FactRow> : null}
      <LinkRow label="Edit the house" onPress={() => router.push('/house/edit')} />
    </Card>
  );
}

function LoanRow({ loan }: { loan: Bill }) {
  const router = useRouter();
  const state = billState(loan);
  return (
    <Row
      mark={<Mark logo={loan.provider} icon={<BillIcon kind={loan.kind} />} />}
      title={loan.kind === 'MORTGAGE' ? 'Mortgage' : 'Rent'}
      detail={loan.provider ?? loan.name}
      value={loan.amount !== null ? amountText(loan.amount, loan.frequency) : null}
      state={state.text}
      tone={state.tone}
      onPress={() => router.push({ pathname: '/bills/[id]', params: { id: loan.id } })}
    />
  );
}

function Appliances({ appliances }: { appliances: HouseItem[] }) {
  if (appliances.length === 0) return null;
  return (
    <Card label="Appliances">
      {appliances.map((appliance) => (
        <ItemRow
          key={appliance.id}
          item={appliance}
          mark={<Mark logo={appliance.detail} icon={<ApplianceIcon size={20} name={appliance.name} />} />}
          detail={applianceDetail(appliance)}
          state={warrantyState(appliance)}
        />
      ))}
    </Card>
  );
}

/** The tradespeople the household used. A tap on the phone calls them; a tap on the row edits them. */
function People({ contacts }: { contacts: HouseItem[] }) {
  if (contacts.length === 0) return null;
  return (
    <Card label="Tradespeople">
      {contacts.map((contact) => (
        <ItemRow
          key={contact.id}
          item={contact}
          title={[contact.name, contact.detail].filter(Boolean).join(', ')}
          mark={<Mark icon={<PersonIcon size={20} color={hestia.colors.stone} />} />}
          detail={contactDetail(contact)}
          action={contact.phone ? <CallButton name={contact.name} phone={contact.phone} /> : null}
        />
      ))}
    </Card>
  );
}

function CallButton({ name, phone }: { name: string; phone: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Call ${name}, ${phone}`}
      onPress={() => callPhone(phone)}
      style={({ pressed }) => [styles.call, pressed && styles.pressed]}
    >
      <PhoneIcon size={18} color={hestia.colors.ink} />
    </Pressable>
  );
}

/** A row for something of the house, which opens its form. */
function ItemRow({ item, state = null, title = item.name, ...row }: {
  item: HouseItem;
  title?: string;
  state?: ItemState | null;
} & Pick<RowProps, 'mark' | 'detail' | 'action'>) {
  const router = useRouter();
  return (
    <Row
      {...row}
      title={title}
      state={state?.text}
      tone={state?.tone}
      onPress={() => router.push({ pathname: '/house/item', params: { id: item.id } })}
    />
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
  call: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  pressed: { opacity: 0.7 },
});
