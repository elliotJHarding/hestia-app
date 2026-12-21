import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInsurancePolicies, useVehicles, type InsurancePolicy } from '@meals_client/core';
import { carDescription, policiesOf } from '../../../components/cars/carStatus';
import { PhoneIcon, WarningIcon } from '../../../components/cars/icons';
import { Card, FactRow } from '../../../components/hestia/Row';
import { shortDate } from '../../../components/hestia/dates';
import {
  CallCard,
  callPhone,
  HelpNote,
  HelpTopBar,
  helpStyles,
  PhoneValue,
  phoneSource,
} from '../../../components/hestia/Help';
import { HText } from '../../../components/hestia/Text';
import { hestia } from '../../../theme/hestia';

const SAFETY_STEPS = [
  'Move off the road if you can. Turn on the hazard lights.',
  'On a motorway, use the hard shoulder or an emergency area. Get out on the left side, away from traffic.',
  'Wait behind the barrier, not in the car. Leave animals in the car.',
  'If you cannot get out of a live lane, stay in the car with your seat belt on, and call 999.',
];

/**
 * Broken down: what to do, as the "Broken down" mockup. It reads only the cars and policies that the
 * phone keeps a copy of (platform/offlineCopy.ts), so it works with no signal.
 * The numbers are selectable text: the app has no clipboard module, so a long press copies them.
 */
export default function BreakdownScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: vehicles } = useVehicles();
  const { data: policies } = useInsurancePolicies();
  const vehicle = vehicles?.find((candidate) => candidate.id === id);
  const { insurance, breakdown } = vehicle ? policiesOf(vehicle, policies) : { insurance: null, breakdown: null };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={helpStyles.screen}>
      <ScrollView contentContainerStyle={helpStyles.content}>
        <HelpTopBar backLabel={vehicle?.name ?? 'Cars'} fallback="/cars" saved={Boolean(vehicles)} />

        <HText accessibilityRole="header" style={helpStyles.title}>Broken down</HText>

        <CallCard
          colour={hestia.colors.problem}
          icon={<WarningIcon size={26} color={hestia.colors.surface} />}
          title="In danger? Call 999"
          detail="If the car is in a live lane, or someone is hurt"
          onPress={() => callPhone('999')}
        />
        <BreakdownCall breakdown={breakdown} />

        {vehicle ? (
          <Card label="They will ask for">
            {breakdown?.policyNumber ? <FactRow strong label="Membership no.">{breakdown.policyNumber}</FactRow> : null}
            {vehicle.registration ? <FactRow strong label="Number plate">{vehicle.registration}</FactRow> : null}
            <FactRow strong label="Car">{carDescription(vehicle)}</FactRow>
          </Card>
        ) : null}

        {breakdown ? <YourCover breakdown={breakdown} /> : null}

        <Card label="Stay safe">
          {SAFETY_STEPS.map((step, index) => (
            <View key={step} style={styles.step}>
              <View style={styles.stepNumber}>
                <HText style={styles.stepNumberText}>{index + 1}</HText>
              </View>
              <HText style={styles.stepText}>{step}</HText>
            </View>
          ))}
        </Card>

        <Card label="If it was an accident">
          {insurance ? (
            <>
              <FactRow strong label="After an accident">
                <PhoneValue
                  name={insurance.provider ?? insurance.name}
                  phone={insurance.helpPhone ?? null}
                  source={phoneSource(insurance.provider, insurance.helpPhoneSource, insurance.helpPhoneBasis)}
                />
              </FactRow>
              {insurance.policyNumber ? <FactRow strong label="Insurance policy">{insurance.policyNumber}</FactRow> : null}
            </>
          ) : null}
          <HText style={styles.accident}>
            In an accident, get the other driver's name, phone, address, plate and insurer. Take photos. Do not admit fault.
          </HText>
        </Card>

        <HelpNote />
      </ScrollView>
    </SafeAreaView>
  );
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
      onPress={() => callPhone(phone)}
    />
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
    <Card label="Your cover">
      <FactRow label="Roadside help">{answer('roadside')}</FactRow>
      <FactRow label="Tow anywhere">{answer('recovery')}</FactRow>
      <FactRow label="Help at home">{answer('atHome')}</FactRow>
      <FactRow label="Help in Europe">{answer('europe')}</FactRow>
      {breakdown.renewalDate ? <FactRow strong label="Cover valid to">{shortDate(breakdown.renewalDate)}</FactRow> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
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
  yes: { color: hestia.colors.okInk },
  no: { color: hestia.colors.problem },
  unknown: { fontSize: 14, color: hestia.colors.muted },
});
