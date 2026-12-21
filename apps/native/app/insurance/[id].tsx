import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInsurancePolicies, useTodos, useVehicles, type BreakdownCover, type InsurancePolicy } from '@meals_client/core';
import { pounds, sourceText, yearlyPremium } from '../../components/cars/carStatus';
import { PhoneIcon } from '../../components/cars/icons';
import { shortDate } from '../../components/hestia/dates';
import { BackIcon, CheckIcon } from '../../components/hestia/icons';
import { policyKindLabel } from '../../components/hestia/insurance';
import { Card, FactRow, Mark } from '../../components/hestia/Row';
import { STATUS_INK, StatusMark } from '../../components/hestia/Status';
import { HText } from '../../components/hestia/Text';
import { NeedsYou } from '../../components/todos/TodoRow';
import { todosOfPolicies } from '../../components/todos/todos';
import { PolicyIcon } from '../../components/insurance/PolicyIcon';
import { carOf, policyState, renewalChange, renewalChangeText } from '../../components/insurance/policyStatus';
import { contentColumn, hestia } from '../../theme/hestia';

/** One policy: its state, who to call, and the details a member needs to make a claim or to compare prices. */
export default function PolicyScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: policies, isLoading } = useInsurancePolicies();
  const policy = policies?.find((candidate) => candidate.id === id);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="link"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/insurance'))}
            style={styles.back}
          >
            <BackIcon />
            <HText style={styles.backLabel}>Insurance</HText>
          </Pressable>
          {policy ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/insurance/edit', params: { id: policy.id } })}
              style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
            >
              <HText style={styles.editLabel}>Edit</HText>
            </Pressable>
          ) : null}
        </View>
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
        {!isLoading && !policy ? <HText style={styles.note}>This policy is not in your household any more.</HText> : null}
        {policy ? <PolicyDetails policy={policy} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function PolicyDetails({ policy }: { policy: InsurancePolicy }) {
  const { data: todos } = useTodos();
  const router = useRouter();
  const { data: vehicles } = useVehicles();
  const state = policyState(policy);
  const car = carOf(policy, vehicles);
  const yearly = yearlyPremium(policy.premium, policy.premiumFrequency);
  const premium =
    policy.premium === null
      ? null
      : policy.premiumFrequency === 'MONTHLY'
        ? `${pounds(policy.premium)} a month${yearly ? ` (${pounds(yearly)} a year)` : ''}`
        : `${pounds(policy.premium)}${policy.premiumFrequency === 'ANNUAL' ? ' a year' : ''}`;
  const renewalSource = sourceText(policy.renewalDateSource ?? null, policy.renewalDateBasis ?? null);
  const renewal = renewalChange(policy);
  const renewalText = renewalChangeText(policy);

  return (
    <>
      <View style={styles.head}>
        <View style={styles.headLine}>
          <Mark large logo={policy.provider} icon={<PolicyIcon kind={policy.kind} size={28} />} />
          <View style={styles.headText}>
            <HText accessibilityRole="header" style={styles.title}>{policy.name}</HText>
            <HText style={styles.kind}>{[policy.provider, policyKindLabel(policy.kind)].filter(Boolean).join(' · ')}</HText>
          </View>
        </View>
        <View style={styles.state}>
          <StatusMark tone={state.tone} />
          <HText style={[styles.stateText, { color: STATUS_INK[state.tone] }]}>{state.text}</HText>
        </View>
        {state.advice ? <HText style={styles.advice}>{state.advice}</HText> : null}
      </View>

      <NeedsYou todos={todosOfPolicies(todos, policy.id)} />

      <CallInsurer policy={policy} />

      <Card label="The policy">
        {policy.policyNumber ? <FactRow strong label="Policy number">{policy.policyNumber}</FactRow> : null}
        {policy.renewalDate ? (
          <FactRow label="Renews">
            <View>
              <HText style={styles.value}>{shortDate(policy.renewalDate)}</HText>
              {renewalSource ? <HText style={styles.source}>{renewalSource}</HText> : null}
            </View>
          </FactRow>
        ) : null}
        {premium || renewalText ? (
          <FactRow label="Price">
            <View>
              {premium ? <HText selectable style={styles.value}>{premium}</HText> : null}
              {renewalText ? (
                <HText style={[styles.renewalPrice, renewal?.change != null && renewal.change > 0 && styles.renewalUp]}>
                  {renewalText}
                </HText>
              ) : null}
            </View>
          </FactRow>
        ) : null}
        {car ? (
          <FactRow label="Car">
            <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/cars/[id]', params: { id: car.id } })}>
              <HText style={styles.link}>{car.name}</HText>
            </Pressable>
          </FactRow>
        ) : null}
        {policy.namedDrivers ? <FactRow label="Drivers">{policy.namedDrivers}</FactRow> : null}
        {policy.coverSummary ? <FactRow label="Covers">{policy.coverSummary}</FactRow> : null}
      </Card>

      {policy.kind === 'BREAKDOWN' && policy.breakdownCover ? <CoverChecks cover={policy.breakdownCover} /> : null}

      {policy.notes ? (
        <Card label="Hestia's notes">
          <FactRow label="Hestia noted">{policy.notes}</FactRow>
        </Card>
      ) : null}
    </>
  );
}

/** The insurer's claims or breakdown number, which a tap calls. Without one, Hestia can look for it. */
function CallInsurer({ policy }: { policy: InsurancePolicy }) {
  const router = useRouter();
  const insurer = policy.provider ?? policy.name;
  const purpose = policy.kind === 'BREAKDOWN' ? 'breakdown help' : 'claims';
  if (!policy.helpPhone) {
    return (
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: 'insurance' } })}
        style={({ pressed }) => [styles.call, styles.callEmpty, pressed && styles.pressed]}
      >
        <PhoneIcon size={20} color={hestia.colors.stoneLight} />
        <View style={styles.callText}>
          <HText style={styles.callTitle}>{`No ${purpose} number yet`}</HText>
          <HText style={styles.callDetail}>{`Ask Hestia to find the ${insurer} number`}</HText>
        </View>
      </Pressable>
    );
  }
  const phone = policy.helpPhone;
  const source = policy.helpPhoneBasis ?? (policy.helpPhoneSource === 'MEMBER' ? 'You typed it' : null);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Call ${insurer} ${purpose}, ${phone}`}
      onPress={() => void Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`)}
      style={({ pressed }) => [styles.call, pressed && styles.pressed]}
    >
      <PhoneIcon size={20} color={hestia.colors.ink} />
      <View style={styles.callText}>
        <HText style={styles.callTitle}>{`Call ${insurer} ${purpose}`}</HText>
        <HText selectable style={styles.callNumber}>{phone}</HText>
        {source ? <HText style={styles.callDetail}>{source}</HText> : null}
      </View>
    </Pressable>
  );
}

const COVER_PARTS: { key: keyof BreakdownCover; label: string }[] = [
  { key: 'roadside', label: 'Help at the roadside' },
  { key: 'recovery', label: 'A tow anywhere in the UK' },
  { key: 'atHome', label: 'Help at home' },
  { key: 'europe', label: 'Help in Europe' },
];

/** What the breakdown cover includes: a check for yes, a dash for no, a ring when not known. */
function CoverChecks({ cover }: { cover: BreakdownCover }) {
  return (
    <Card label="Breakdown cover">
      {COVER_PARTS.map(({ key, label }) => (
        <View key={key} style={styles.coverRow}>
          {cover[key] === true ? (
            <CheckIcon size={15} color={hestia.colors.stone} />
          ) : cover[key] === false ? (
            <HText style={styles.coverNo}>–</HText>
          ) : (
            <StatusMark tone="unknown" size={15} />
          )}
          <HText style={[styles.value, cover[key] === false && styles.coverOff]}>{label}</HText>
          <HText style={styles.coverAnswer}>{cover[key] === true ? 'Yes' : cover[key] === false ? 'No' : 'Not known'}</HText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: {
    ...contentColumn,
    paddingHorizontal: hestia.gutter,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  editButton: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.surface,
  },
  editLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  head: { gap: 4 },
  headLine: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  kind: { fontSize: 13, color: hestia.colors.muted },
  title: { fontFamily: hestia.fonts.bold, fontSize: 24, lineHeight: 30 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  stateText: { fontFamily: hestia.fonts.medium, fontSize: 15 },
  advice: { fontSize: 13, lineHeight: 19, color: hestia.colors.inkSoft },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: hestia.colors.rule,
    borderRadius: hestia.radius.card,
    backgroundColor: hestia.colors.surface,
  },
  callEmpty: { borderStyle: 'dashed', borderColor: hestia.colors.dashed, backgroundColor: 'transparent' },
  callText: { flex: 1, gap: 2 },
  callTitle: { fontFamily: hestia.fonts.semiBold, fontSize: 15 },
  callNumber: { fontFamily: hestia.fonts.semiBold, fontSize: 18, color: hestia.colors.emberDeep },
  callDetail: { fontSize: 12, color: hestia.colors.muted },
  value: { fontSize: 14 },
  renewalPrice: { marginTop: 2, fontSize: 13, color: hestia.colors.muted },
  renewalUp: { color: hestia.colors.emberDeep },
  source: { marginTop: 2, fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  link: { fontSize: 14, color: hestia.colors.emberDeep },
  coverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  coverNo: { width: 15, textAlign: 'center', color: hestia.colors.muted },
  coverOff: { color: hestia.colors.muted },
  coverAnswer: { marginLeft: 'auto', fontSize: 13, color: hestia.colors.muted },
  note: { fontSize: 13, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
