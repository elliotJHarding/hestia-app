import type { ReactNode } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInsurancePolicies, useVehicles, type DateSource, type InsurancePolicy } from '@meals_client/core';
import { carDescription, policiesOf } from '../../../components/cars/carStatus';
import { PhoneIcon, WarningIcon } from '../../../components/cars/icons';
import { GridRow, Section } from '../../../components/cars/parts';
import { shortDate } from '../../../components/hestia/dates';
import { BackIcon, CheckIcon } from '../../../components/hestia/icons';
import { HText } from '../../../components/hestia/Text';
import { hestia } from '../../../theme/hestia';

const SAFETY_STEPS = [
  'Move off the road if you can. Turn on the hazard lights.',
  'On a motorway, use the hard shoulder or an emergency area. Get out on the left side, away from traffic.',
  'Wait behind the barrier, not in the car. Leave animals in the car.',
  'If you cannot get out of a live lane, stay in the car with your seat belt on, and call 999.',
];

/** Opens the phone's dialler. The server keeps only digits, spaces, +, - and brackets in a help number. */
const call = (phone: string) => void Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);

/**
 * Broken down: what to do, as the "Broken down" mockup. It reads only the cars and policies that the
 * phone keeps a copy of (platform/offlineCopy.ts), so it works with no signal.
 * The numbers are selectable text: the app has no clipboard module, so a long press copies them.
 */
export default function BreakdownScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: vehicles } = useVehicles();
  const { data: policies } = useInsurancePolicies();
  const vehicle = vehicles?.find((candidate) => candidate.id === id);
  const { insurance, breakdown } = vehicle ? policiesOf(vehicle, policies) : { insurance: null, breakdown: null };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="link"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/cars'))}
            style={styles.back}
          >
            <BackIcon />
            <HText style={styles.backLabel}>{vehicle?.name ?? 'Cars'}</HText>
          </Pressable>
          {Platform.OS !== 'web' && vehicles ? (
            <View style={styles.saved}>
              <CheckIcon size={13} color={hestia.colors.muted} />
              <HText style={styles.savedText}>Saved on this phone</HText>
            </View>
          ) : null}
        </View>

        <HText accessibilityRole="header" style={styles.title}>Broken down</HText>

        <CallCard
          colour={hestia.colors.problem}
          icon={<WarningIcon size={26} color={hestia.colors.surface} />}
          title="In danger? Call 999"
          detail="If the car is in a live lane, or someone is hurt"
          onPress={() => call('999')}
        />
        <BreakdownCall breakdown={breakdown} />

        {vehicle ? (
          <Section title="They will ask for">
            {breakdown?.policyNumber ? <GridRow strong label="Membership">{breakdown.policyNumber}</GridRow> : null}
            {vehicle.registration ? <GridRow strong label="Number plate">{vehicle.registration}</GridRow> : null}
            <GridRow strong label="Car">{carDescription(vehicle)}</GridRow>
          </Section>
        ) : null}

        {breakdown ? <YourCover breakdown={breakdown} /> : null}

        <Section title="Stay safe">
          {SAFETY_STEPS.map((step, index) => (
            <View key={step} style={styles.step}>
              <View style={styles.stepNumber}>
                <HText style={styles.stepNumberText}>{index + 1}</HText>
              </View>
              <HText style={styles.stepText}>{step}</HText>
            </View>
          ))}
        </Section>

        <Section title="If it was an accident">
          {insurance ? (
            <>
              <GridRow strong label="Insurer">
                <PhoneValue
                  name={insurance.provider ?? insurance.name}
                  phone={insurance.helpPhone ?? null}
                  source={phoneSource(insurance.provider, insurance.helpPhoneSource, insurance.helpPhoneBasis)}
                />
              </GridRow>
              {insurance.policyNumber ? <GridRow strong label="Policy">{insurance.policyNumber}</GridRow> : null}
            </>
          ) : null}
          <HText style={styles.accident}>
            Get the other driver's name, phone, address, plate and insurer. Take photos. Do not admit fault.
          </HText>
        </Section>

        <HText style={styles.note}>
          {Platform.OS === 'web'
            ? 'Each number shows the email it came from. Press and hold a number to copy it.'
            : 'This screen works with no signal: the phone keeps a copy. Each number shows the email it came from. Press and hold a number to copy it.'}
        </HText>
      </ScrollView>
    </SafeAreaView>
  );
}

function CallCard({
  colour, icon, title, detail, aside, onPress,
}: {
  colour: string;
  icon: ReactNode;
  title: string;
  detail: string;
  aside?: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.call, { backgroundColor: colour }, pressed && styles.pressed]}
    >
      {icon}
      <View style={styles.callText}>
        <HText style={styles.callTitle}>{title}</HText>
        <HText style={styles.callDetail}>{detail}</HText>
      </View>
      {aside ? <HText style={styles.callAside}>{aside}</HText> : null}
    </Pressable>
  );
}

/** "From an RAC email, 2 May": where the number came from, so a member can check it. */
function phoneSource(provider: string | null, source: DateSource | null | undefined, basis: string | null | undefined) {
  if (basis) return basis;
  if (source === 'MEMBER') return 'You typed it';
  if (source === 'EMAIL') return provider ? `From a ${provider} email` : 'From an email';
  return null;
}

function BreakdownCall({ breakdown }: { breakdown: InsurancePolicy | null }) {
  const router = useRouter();
  if (!breakdown?.helpPhone) {
    return (
      <CallCard
        colour={hestia.colors.ink}
        icon={<PhoneIcon />}
        title="No breakdown number yet"
        detail={breakdown ? `Ask Hestia to find the ${breakdown.provider ?? 'breakdown'} number` : 'Ask Hestia to find your breakdown cover'}
        onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: 'cars' } })}
      />
    );
  }
  const provider = breakdown.provider ?? breakdown.name;
  const phone = breakdown.helpPhone;
  return (
    <CallCard
      colour={hestia.colors.ink}
      icon={<PhoneIcon />}
      title={`Call ${provider} breakdown`}
      detail={phone}
      aside={phoneSource(breakdown.provider, breakdown.helpPhoneSource, breakdown.helpPhoneBasis)}
      onPress={() => call(phone)}
    />
  );
}

/** A provider and its phone number, which a tap calls, and where the number came from. */
function PhoneValue({ name, phone, source }: { name: string; phone: string | null; source: string | null }) {
  if (!phone) return <HText style={styles.strongText}>{name}</HText>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Call ${name}, ${phone}`} onPress={() => call(phone)}>
      <HText selectable style={styles.strongText}>
        {`${name}, `}
        <HText style={styles.phoneLink}>{phone}</HText>
      </HText>
      {source ? <HText style={styles.phoneSource}>{source}</HText> : null}
    </Pressable>
  );
}

const COVER_ANSWERS = {
  roadside: { yes: 'Yes', no: 'No' },
  recovery: { yes: 'Yes, anywhere in the UK', no: 'No: no tow to a garage or home' },
  atHome: { yes: 'Yes', no: 'No: home callout not included' },
  europe: { yes: 'Yes', no: 'No: UK only' },
};

function YourCover({ breakdown }: { breakdown: InsurancePolicy }) {
  const cover = breakdown.breakdownCover;
  const answer = (part: keyof typeof COVER_ANSWERS) => {
    const included = cover?.[part] ?? null;
    if (included === null) return <HText style={styles.unknown}>Not known</HText>;
    return (
      <HText style={[styles.strongText, included ? styles.yes : styles.no]}>
        {included ? COVER_ANSWERS[part].yes : COVER_ANSWERS[part].no}
      </HText>
    );
  };
  return (
    <Section title="Your cover">
      <GridRow label="Roadside">{answer('roadside')}</GridRow>
      <GridRow label="Tow anywhere">{answer('recovery')}</GridRow>
      <GridRow label="At home">{answer('atHome')}</GridRow>
      <GridRow label="In Europe">{answer('europe')}</GridRow>
      {breakdown.renewalDate ? <GridRow strong label="Valid until">{shortDate(breakdown.renewalDate)}</GridRow> : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: {
    width: '100%',
    maxWidth: hestia.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: hestia.gutter,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  backLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  savedText: { fontSize: 12, color: hestia.colors.muted },
  title: { fontFamily: hestia.fonts.bold, fontSize: 26 },
  call: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: hestia.radius.card },
  callText: { flex: 1 },
  callTitle: { fontFamily: hestia.fonts.bold, fontSize: 16, color: hestia.colors.surface },
  callDetail: { fontSize: 13, color: hestia.colors.surface, opacity: 0.9 },
  callAside: { maxWidth: 110, fontSize: 12, textAlign: 'right', color: hestia.colors.surface, opacity: 0.75 },
  step: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  stepNumber: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hestia.colors.paper,
  },
  stepNumberText: { fontFamily: hestia.fonts.bold, fontSize: 12 },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20 },
  accident: {
    paddingTop: 8,
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
    fontSize: 13,
    lineHeight: 19,
    color: hestia.colors.stone,
  },
  strongText: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  phoneLink: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.emberDeep },
  phoneSource: { marginTop: 2, fontSize: 12, color: hestia.colors.muted },
  yes: { color: hestia.colors.okInk },
  no: { color: hestia.colors.problem },
  unknown: { fontSize: 14, color: hestia.colors.muted },
  note: { fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  pressed: { opacity: 0.7 },
});
