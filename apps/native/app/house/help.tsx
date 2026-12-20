import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHouse, useInsurancePolicies, type House, type InsurancePolicy } from '@meals_client/core';
import { PhoneIcon } from '../../components/cars/icons';
import { GridRow, Section } from '../../components/cars/parts';
import { changeDate, shortDate } from '../../components/hestia/dates';
import {
  CallCard,
  callPhone,
  HelpNote,
  HelpTopBar,
  helpStyles,
  PhoneValue,
  phoneSource,
} from '../../components/hestia/Help';
import { HText } from '../../components/hestia/Text';
import { places } from '../../components/house/house';
import { BoltIcon, DropIcon, FlameIcon } from '../../components/house/icons';
import { hestia } from '../../theme/hestia';

/** The national gas emergency line and the power cut line: the same for every home in Great Britain. */
const GAS_EMERGENCY = '0800 111 999';
const POWER_CUT = '105';

/**
 * Something wrong at home: what to do, as the "Something wrong at home" mockup. Like the breakdown
 * screen, it reads only the house and the policies that the phone keeps a copy of, so it works with no signal.
 */
export default function HouseHelpScreen() {
  const { data: house } = useHouse();
  const { data: policies } = useInsurancePolicies();
  const emergency = policies?.find((policy) => policy.kind === 'HOME_EMERGENCY') ?? null;
  const claims = (policies ?? []).filter((policy) => policy.kind === 'HOME' || policy.kind === 'CONTENTS');
  const emergencyName = emergency ? (emergency.provider ?? emergency.name) : null;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={helpStyles.screen}>
      <ScrollView contentContainerStyle={helpStyles.content}>
        <HelpTopBar backLabel="House" fallback="/house" saved={house !== undefined} />

        <HText accessibilityRole="header" style={helpStyles.title}>Something wrong?</HText>

        <CallCard
          colour={hestia.colors.problem}
          icon={<FlameIcon size={26} color={hestia.colors.surface} />}
          title={`Smell gas? Call ${GAS_EMERGENCY}`}
          detail="Open the windows. Do not use switches. Go outside to call."
          onPress={() => callPhone(GAS_EMERGENCY)}
        />
        <CallCard
          colour={hestia.colors.ink}
          icon={<BoltIcon size={26} color={hestia.colors.surface} />}
          title={`Power cut? Call ${POWER_CUT}`}
          detail="Free. It finds your local network."
          onPress={() => callPhone(POWER_CUT)}
        />
        <CallCard
          colour={hestia.colors.ink}
          icon={<DropIcon size={26} color={hestia.colors.surface} />}
          title="Water leak? Turn off the stopcock"
          detail={[
            house?.stopcock ? `${house.stopcock}.` : 'Add where it is, before you need it.',
            emergencyName && emergency?.helpPhone ? `Then call ${emergencyName}.` : null,
          ]
            .filter(Boolean)
            .join(' ')}
          onPress={emergency?.helpPhone ? () => callPhone(emergency.helpPhone!) : undefined}
        />

        <WhereThingsAre house={house} />
        <EmergencyCover policy={emergency} />
        {claims.map((policy) => (
          <Claim key={policy.id} policy={policy} />
        ))}

        <HelpNote />
      </ScrollView>
    </SafeAreaView>
  );
}

function WhereThingsAre({ house }: { house: House | null | undefined }) {
  const router = useRouter();
  const known = places(house);
  const changed = house?.lastChange ? `Changed by ${house.lastChange.name}, ${changeDate(house.lastChange.at)}` : null;
  return (
    <Section title="Where things are">
      {known.map((place) => (
        <GridRow key={place.label} strong label={place.label}>{place.value}</GridRow>
      ))}
      {known.length === 0 ? (
        <HText style={styles.rowNote}>Nothing yet. Add where the stopcock, fuse box and meters are.</HText>
      ) : null}
      <View style={styles.footer}>
        <HText style={styles.footerText}>{changed ?? ''}</HText>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/house/edit')}
          style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
        >
          <HText style={styles.editLabel}>Edit</HText>
        </Pressable>
      </View>
    </Section>
  );
}

/** The home emergency cover from Insurance: who to call, and what it covers. */
function EmergencyCover({ policy }: { policy: InsurancePolicy | null }) {
  const router = useRouter();
  if (!policy) {
    return (
      <Section title="Home emergency cover">
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', area: 'house' } })}
          style={styles.row}
        >
          <HText style={styles.link}>No home emergency cover found. Ask Hestia to look for it</HText>
        </Pressable>
      </Section>
    );
  }
  const provider = policy.provider ?? policy.name;
  const phone = policy.helpPhone ?? null;
  return (
    <Section title="Home emergency cover">
      {phone ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Call ${provider}, ${phone}`}
          onPress={() => callPhone(phone)}
          style={({ pressed }) => [styles.callRow, pressed && styles.pressed]}
        >
          <PhoneIcon size={18} color={hestia.colors.ink} />
          <View style={styles.callText}>
            <HText style={styles.callTitle}>{`Call ${provider}`}</HText>
            <HText selectable style={styles.callNumber}>{phone}</HText>
          </View>
          <HText style={styles.callSource}>{phoneSource(policy.provider, policy.helpPhoneSource, policy.helpPhoneBasis)}</HText>
        </Pressable>
      ) : (
        <HText style={styles.rowNote}>{`No number for ${provider} yet. Ask Hestia to find it.`}</HText>
      )}
      {policy.policyNumber ? <GridRow strong label="Account">{policy.policyNumber}</GridRow> : null}
      {policy.coverSummary ? <GridRow label="Covers">{policy.coverSummary}</GridRow> : null}
      {policy.renewalDate ? <GridRow label="Valid until">{shortDate(policy.renewalDate)}</GridRow> : null}
    </Section>
  );
}

/** A buildings or contents policy: who to call to claim, and what to do first. */
function Claim({ policy }: { policy: InsurancePolicy }) {
  return (
    <Section title={policy.kind === 'CONTENTS' ? 'To claim for contents' : 'If you must claim'}>
      <GridRow strong label="Insurer">
        <PhoneValue
          name={policy.provider ?? policy.name}
          phone={policy.helpPhone ?? null}
          source={phoneSource(policy.provider, policy.helpPhoneSource, policy.helpPhoneBasis)}
        />
      </GridRow>
      {policy.policyNumber ? <GridRow strong label="Policy">{policy.policyNumber}</GridRow> : null}
      {policy.coverSummary ? <GridRow label="Cover">{policy.coverSummary}</GridRow> : null}
      <HText style={styles.advice}>Take photos before a repair. Keep the damaged items and the receipts.</HText>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  rowNote: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
    fontSize: 13,
    color: hestia.colors.muted,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  footerText: { flexShrink: 1, fontSize: 12, color: hestia.colors.muted },
  editButton: {
    minHeight: 32,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.surface,
  },
  editLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 13 },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  callText: { flex: 1 },
  callTitle: { fontFamily: hestia.fonts.bold, fontSize: 15 },
  callNumber: { fontSize: 13, color: hestia.colors.stone },
  callSource: { maxWidth: 110, fontSize: 12, textAlign: 'right', color: hestia.colors.muted },
  advice: {
    paddingTop: 8,
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
    fontSize: 13,
    lineHeight: 19,
    color: hestia.colors.stone,
  },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  pressed: { opacity: 0.7 },
});
