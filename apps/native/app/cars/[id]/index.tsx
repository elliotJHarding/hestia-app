import { useState, type ReactNode } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isAxiosError } from 'axios';
import {
  useDrawVehiclePicture,
  useInsurancePolicies,
  useTodos,
  useVehicles,
  type InsurancePolicy,
  type Vehicle,
} from '@meals_client/core';
import { CarPicture } from '../../../components/cars/CarPicture';
import {
  breakdownDate,
  carDateTone,
  carFacts,
  comingUpOf,
  financeDistance,
  inDays,
  insuranceDate,
  km,
  motDate,
  perKm,
  policiesOf,
  pounds,
  roadTaxDate,
  runningCosts,
  serviceDate,
  sourceText,
  untilText,
  type CarDate,
} from '../../../components/cars/carStatus';
import { CoverIcon, EstimateRing, MotIcon, RoadTaxIcon, SourceIcon, WarningIcon } from '../../../components/cars/icons';
import { GridRow, Plate, Section } from '../../../components/cars/parts';
import { shortDate } from '../../../components/hestia/dates';
import { STATUS_INK, StatusMark } from '../../../components/hestia/Status';
import { policyState } from '../../../components/insurance/policyStatus';
import { NeedsYou } from '../../../components/todos/TodoRow';
import { todosOfCar } from '../../../components/todos/todos';
import { BackIcon } from '../../../components/hestia/icons';
import { HText } from '../../../components/hestia/Text';
import { hestia } from '../../../theme/hestia';

/** One car: everything about it, as the "One car" mockup. */
export default function CarScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: vehicles, isLoading } = useVehicles();
  const { data: policies } = useInsurancePolicies();
  const vehicle = vehicles?.find((candidate) => candidate.id === id);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Pressable accessibilityRole="link" onPress={() => back(router, '/cars')} style={styles.back}>
            <BackIcon />
            <HText style={styles.backLabel}>Cars</HText>
          </Pressable>
          {vehicle ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/cars/edit', params: { id: vehicle.id } })}
              style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
            >
              <HText style={styles.editLabel}>Edit</HText>
            </Pressable>
          ) : null}
        </View>
        {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
        {!isLoading && !vehicle ? <HText style={styles.note}>This car is not in your household any more.</HText> : null}
        {vehicle ? <CarDetails vehicle={vehicle} policies={policies} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function back(router: ReturnType<typeof useRouter>, fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

function CarDetails({ vehicle, policies }: { vehicle: Vehicle; policies: InsurancePolicy[] | undefined }) {
  const { insurance, breakdown } = policiesOf(vehicle, policies);
  const router = useRouter();
  const { data: todos } = useTodos();
  const dates = [serviceDate(vehicle), breakdownDate(breakdown), motDate(vehicle), roadTaxDate(vehicle), insuranceDate(vehicle, insurance)];
  const policyName = (policyId: string | null) => policies?.find((policy) => policy.id === policyId)?.name ?? null;

  return (
    <>
      <CarHero vehicle={vehicle} />
      <NeedsYou
        todos={todosOfCar(todos, vehicle.id, policies)}
        aboutOf={(todo) => policyName(todo.policyId)}
        openOf={(todo) => (todo.policyId ? () => router.push({ pathname: '/insurance/[id]', params: { id: todo.policyId! } }) : undefined)}
      />
      <LegalToDrive vehicle={vehicle} insurance={insurance} />
      {vehicle.soldOn ? null : <ComingUp dates={dates} />}
      <Cover insurance={insurance} breakdown={breakdown} />
      <Running vehicle={vehicle} />
      <Money vehicle={vehicle} insurance={insurance} breakdown={breakdown} />
      <DrawAgain vehicle={vehicle} />
    </>
  );
}

function CarHero({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();
  const facts = [...carFacts(vehicle), vehicle.mainDriver ? `${vehicle.mainDriver} drives it` : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={styles.hero}>
      <CarPicture vehicle={vehicle} width={320} />
      <HText accessibilityRole="header" style={styles.title}>{vehicle.name}</HText>
      <View style={styles.heroFacts}>
        {vehicle.registration ? <Plate large registration={vehicle.registration} /> : null}
        {facts ? <HText style={styles.heroFactsText}>{facts}</HText> : null}
      </View>
      {vehicle.soldOn ? (
        <HText style={styles.note}>{`Sold ${shortDate(vehicle.soldOn)}`}</HText>
      ) : (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/cars/[id]/breakdown', params: { id: vehicle.id } })}
          style={({ pressed }) => [styles.brokenDown, pressed && styles.pressed]}
        >
          <WarningIcon />
          <HText style={styles.brokenDownLabel}>Broken down?</HText>
        </Pressable>
      )}
    </View>
  );
}

function LegalToDrive({ vehicle, insurance }: { vehicle: Vehicle; insurance: InsurancePolicy | null }) {
  const editCar = { pathname: '/cars/edit', params: { id: vehicle.id } } as const;
  const taxPaid = [
    vehicle.roadTaxDirectDebit === true ? 'Direct Debit' : vehicle.roadTaxDirectDebit === false ? 'not Direct Debit' : null,
    vehicle.roadTaxYearly ? `${pounds(vehicle.roadTaxYearly)} a year` : null,
  ];
  const insuranceDue = insuranceDate(vehicle, insurance);
  return (
    <Section title="Legal to drive">
      <LegalRow icon={RoadTaxIcon} carDate={roadTaxDate(vehicle)} extra={taxPaid} correct={editCar} />
      <LegalRow icon={MotIcon} carDate={motDate(vehicle)} correct={editCar} />
      <LegalRow
        icon={CoverIcon}
        carDate={insuranceDue}
        // A payment problem or a cover not confirmed hides the date, so the date goes in the source line.
        extra={[insuranceDue.status.tone === 'PROBLEM' && (insuranceDue.status.days ?? -1) >= 0 ? `renews ${shortDate(insuranceDue.status.date!)}` : null]}
        correct={insurance ? { pathname: '/insurance/edit', params: { id: insurance.id } } : '/insurance/edit'}
      />
    </Section>
  );
}

/**
 * A legal row: its icon, its date, and where the date came from. Only a near date or a problem has colour.
 * A tap opens the form to correct the date.
 */
function LegalRow({
  icon: Icon, carDate, extra = [], correct,
}: {
  icon: (props: { size?: number; color?: string }) => ReactNode;
  carDate: CarDate;
  extra?: (string | null)[];
  correct: Href;
}) {
  const router = useRouter();
  const tone = carDateTone(carDate);
  const source = [sourceText(carDate.source, carDate.basis), ...extra].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Correct this date"
      onPress={() => router.push(correct)}
      style={({ pressed }) => [styles.legalRow, pressed && styles.pressed]}
    >
      <View style={styles.legalLine}>
        <Icon size={17} color={hestia.colors.stone} />
        <HText style={styles.legalLabel}>{carDate.label}</HText>
        <View style={styles.legalStatus}>
          <StatusMark tone={tone} size={13} />
          <HText style={[styles.legalValue, { color: STATUS_INK[tone] }]}>{untilText(carDate)}</HText>
        </View>
      </View>
      {source ? (
        <View style={styles.source}>
          <SourceIcon source={carDate.source} />
          <HText style={styles.sourceText}>{source}</HText>
        </View>
      ) : null}
    </Pressable>
  );
}

/** The next 12 months, soonest first: a list, not a chart, so that close dates never overlap. */
function ComingUp({ dates }: { dates: CarDate[] }) {
  const items = comingUpOf(dates);
  if (items.length === 0) return null;
  return (
    <Section title="Coming up">
      {items.map((item) => (
        <View key={`${item.label}-${item.date}`} style={styles.comingRow}>
          <HText style={styles.comingDate}>{shortDate(item.date)}</HText>
          <View style={styles.comingLabel}>
            <HText style={styles.rowValue}>{item.label}</HText>
            {item.estimated ? <EstimateRing size={7} color={hestia.colors.muted} /> : null}
          </View>
          <HText style={[styles.comingDays, item.tone !== 'ok' && { color: STATUS_INK[item.tone] }]}>
            {inDays(item.date)}
          </HText>
        </View>
      ))}
    </Section>
  );
}

function Cover({ insurance, breakdown }: { insurance: InsurancePolicy | null; breakdown: InsurancePolicy | null }) {
  const router = useRouter();
  if (!insurance && !breakdown) {
    return (
      <Section title="Cover">
        <Pressable accessibilityRole="link" onPress={() => router.push('/insurance/edit')} style={styles.row}>
          <HText style={styles.link}>No policies name this car yet. Add one</HText>
        </Pressable>
      </Section>
    );
  }
  const insurer = insurance?.provider ?? insurance?.name ?? null;
  const breakdownText = [breakdown?.provider ?? breakdown?.name, breakdown?.renewalDate ? `renews ${shortDate(breakdown.renewalDate)}` : null]
    .filter(Boolean)
    .join(', ');
  return (
    <Section title="Cover">
      {insurer ? <GridRow label="Insurer">{insurer}</GridRow> : null}
      {insurance?.policyNumber ? <GridRow label="Policy">{insurance.policyNumber}</GridRow> : null}
      {insurance?.namedDrivers ? <GridRow label="Drivers">{insurance.namedDrivers}</GridRow> : null}
      {breakdown ? <GridRow label="Breakdown">{breakdownText}</GridRow> : null}
      {insurance ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/insurance/[id]', params: { id: insurance.id } })}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <HText style={styles.link}>Policy details and claims number</HText>
        </Pressable>
      ) : null}
    </Section>
  );
}

function Running({ vehicle }: { vehicle: Vehicle }) {
  const distance = financeDistance(vehicle);
  const last = vehicle.lastService;
  const lastService = last ? [last.on ? shortDate(last.on) : null, last.mileageKm !== null ? km(last.mileageKm) : null, last.garage] : [];
  const serviceTone = carDateTone(serviceDate(vehicle));
  const serviceSource = sourceText(vehicle.serviceDueSource ?? null, vehicle.serviceDueBasis ?? null);
  const nextService = [vehicle.serviceDue ? shortDate(vehicle.serviceDue) : null, vehicle.serviceDueKm !== null ? km(vehicle.serviceDueKm) : null];
  const advisories = (vehicle.motAdvisories ?? '').split('\n').map((line) => line.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
  const mileage = vehicle.mileageKm !== null ? `${km(vehicle.mileageKm)}${vehicle.mileageOn ? ` on ${shortDate(vehicle.mileageOn)}` : ''}` : null;

  return (
    <Section title="Running it">
      {distance ? <FinanceDistance {...distance} /> : null}
      {mileage ? <GridRow label="Mileage">{mileage}</GridRow> : null}
      {lastService.some(Boolean) ? <GridRow label="Last service">{lastService.filter(Boolean).join(' · ')}</GridRow> : null}
      {nextService.some(Boolean) ? (
        <GridRow label="Next service">
          <View style={styles.serviceDue}>
            <StatusMark tone={serviceTone} size={12} />
            <HText style={[styles.serviceDueText, serviceTone !== 'ok' && { color: STATUS_INK[serviceTone] }]}>
              {`${nextService.filter(Boolean).join(' or ')}${serviceTone === 'problem' ? ', overdue' : ''}`}
            </HText>
          </View>
          {serviceSource ? <HText style={styles.serviceSource}>{serviceSource}</HText> : null}
        </GridRow>
      ) : null}
      {advisories.length > 0 ? (
        <View style={styles.row}>
          <HText style={styles.rowLabel}>Last MOT advisories</HText>
          {advisories.map((advisory) => (
            <HText key={advisory} style={styles.bullet}>{`•  ${advisory}`}</HText>
          ))}
        </View>
      ) : null}
      {!mileage && !distance && advisories.length === 0 && !lastService.some(Boolean) && !nextService.some(Boolean) ? (
        <HText style={[styles.row, styles.note]}>No mileage or service history yet.</HText>
      ) : null}
    </Section>
  );
}

/** The distance driven against the finance limit, with a line where the member should be today. */
function FinanceDistance({
  drivenKm, limitKm, allowedTodayKm, excessPerKm,
}: NonNullable<ReturnType<typeof financeDistance>>) {
  const overKm = drivenKm - allowedTodayKm;
  const share = (distance: number) => `${Math.min(100, (distance / limitKm) * 100)}%` as const;
  const cost = excessPerKm ? ` Each extra kilometre costs ${perKm(excessPerKm)} at the end.` : '';
  const verdict =
    overKm > 0
      ? `${km(overKm)} ahead of where you should be today.${excessPerKm ? ` At this point that is ${pounds(overKm * excessPerKm)}.` : ''}`
      : `On track. The line shows where you should be today.${cost}`;
  return (
    <View style={styles.row}>
      <View style={styles.spread}>
        <HText style={styles.rowTitle}>Distance on the finance</HText>
        <HText style={styles.rowValue}>{`${km(drivenKm)} of ${km(limitKm)}`}</HText>
      </View>
      <View style={styles.distanceBar}>
        <View
          style={[
            styles.distanceFill,
            { width: share(drivenKm), backgroundColor: overKm > 0 ? hestia.colors.problemBar : hestia.colors.stoneLight },
          ]}
        />
        <View accessibilityLabel="Where you should be today" style={[styles.todayMark, { left: share(allowedTodayKm) }]} />
      </View>
      <HText style={styles.caption}>{`${verdict} Counts all the km on the clock.`}</HText>
    </View>
  );
}

const COST_COLOURS = [hestia.colors.stone, hestia.colors.stoneLight, hestia.colors.field, hestia.colors.chip];

function Money({
  vehicle, insurance, breakdown,
}: {
  vehicle: Vehicle;
  insurance: InsurancePolicy | null;
  breakdown: InsurancePolicy | null;
}) {
  const costs = runningCosts(vehicle, insurance, breakdown);
  const total = costs.reduce((sum, cost) => sum + cost.pounds, 0);
  const finance = vehicle.finance;
  const financeLine = finance
    ? [finance.kind, finance.lender, finance.monthlyPayment !== null ? `${pounds(finance.monthlyPayment)} a month` : null]
        .filter(Boolean)
        .join(' · ')
    : null;
  const finalPayment = finance?.finalPayment
    ? `${pounds(finance.finalPayment)}${finance.endsOn ? `, due ${shortDate(finance.endsOn)}` : ''}`
    : null;
  if (costs.length === 0 && !financeLine) return null;

  return (
    <Section title="Money">
      {costs.length > 0 ? (
        <View style={styles.moneyRow}>
          <View style={styles.spread}>
            <HText style={styles.rowTitle}>Running costs</HText>
            <HText style={styles.total}>{`${pounds(total)} a year`}</HText>
          </View>
          <View style={styles.costBar}>
            {costs.map((cost, index) => (
              <View key={cost.label} style={{ flex: cost.pounds, backgroundColor: COST_COLOURS[index] }} />
            ))}
          </View>
          <View style={styles.costLegend}>
            {costs.map((cost, index) => (
              <View key={cost.label} style={styles.costKey}>
                <View style={[styles.costSwatch, { backgroundColor: COST_COLOURS[index] }]} />
                <HText style={styles.costLabel}>{`${cost.label} ${pounds(cost.pounds)}`}</HText>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {financeLine ? <GridRow label="Finance">{financeLine}</GridRow> : null}
      {finalPayment ? <GridRow label="Final payment">{finalPayment}</GridRow> : null}
    </Section>
  );
}

/** Asks Hestia for a new picture, then opens the chat in which it replies. */
function DrawAgain({ vehicle }: { vehicle: Vehicle }) {
  const router = useRouter();
  const draw = useDrawVehiclePicture();
  const [error, setError] = useState<string | null>(null);

  const onDraw = async () => {
    setError(null);
    try {
      const { conversationId } = await draw.mutateAsync(vehicle.id);
      router.push({ pathname: '/chat/[id]', params: { id: conversationId } });
    } catch (e) {
      setError(problemOf(e, 'Hestia could not start the drawing. Try again.'));
    }
  };

  return (
    <View style={styles.drawWrap}>
      <View style={styles.draw}>
        <HText style={styles.drawText}>
          {vehicle.pictureMadeAt
            ? 'Hestia drew this picture from the make, model, year and colour.'
            : 'Hestia draws each car from its make, model, year and colour.'}
        </HText>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: draw.isPending, disabled: draw.isPending }}
          disabled={draw.isPending}
          onPress={onDraw}
          style={({ pressed }) => [styles.drawButton, (pressed || draw.isPending) && styles.pressed]}
        >
          <HText style={styles.drawLabel}>{vehicle.pictureMadeAt ? 'Draw again' : 'Draw it'}</HText>
        </Pressable>
      </View>
      {error ? <HText accessibilityLiveRegion="polite" style={styles.drawError}>{error}</HText> : null}
    </View>
  );
}

/** The server explains a refusal in a problem detail, for example "Add the car's colour first: …". */
function problemOf(e: unknown, fallback: string): string {
  if (isAxiosError(e) && typeof e.response?.data?.detail === 'string') return e.response.data.detail;
  return fallback;
}

const styles = StyleSheet.create({
  serviceDue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  serviceDueText: { fontSize: 14 },
  serviceSource: { marginTop: 2, fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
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
  hero: { alignItems: 'center' },
  title: { marginTop: 8, fontFamily: hestia.fonts.bold, fontSize: 26, textAlign: 'center' },
  heroFacts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  heroFactsText: { fontSize: 13, color: hestia.colors.stone },
  brokenDown: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    marginTop: 12,
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.surface,
  },
  brokenDownLabel: { fontFamily: hestia.fonts.bold, fontSize: 15 },
  legalRow: { gap: 4, paddingVertical: 11, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  legalLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legalLabel: { fontSize: 14 },
  legalStatus: { marginLeft: 'auto', flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  legalValue: { flexShrink: 1, textAlign: 'right', fontFamily: hestia.fonts.medium, fontSize: 14 },
  source: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 27 },
  comingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  comingDate: { width: 96, fontSize: 14, color: hestia.colors.muted },
  comingLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  comingDays: { fontSize: 13, color: hestia.colors.muted },
  sourceText: { flexShrink: 1, fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  row: { paddingVertical: 10, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: hestia.colors.ruleSoft },
  rowLabel: { fontSize: 14, color: hestia.colors.stone },
  rowTitle: { fontFamily: hestia.fonts.semiBold, fontSize: 14 },
  rowValue: { fontSize: 14 },
  bullet: { marginTop: 4, fontSize: 14, lineHeight: 21 },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  distanceBar: { height: 8, marginTop: 8, marginBottom: 5, borderRadius: 4, backgroundColor: hestia.colors.ruleSoft },
  distanceFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
  todayMark: { position: 'absolute', top: -3, width: 2, height: 14, backgroundColor: hestia.colors.stone },
  caption: { fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
  moneyRow: { paddingTop: 4, paddingBottom: 10, paddingHorizontal: 14 },
  total: { fontFamily: hestia.fonts.bold, fontSize: 18 },
  costBar: { flexDirection: 'row', height: 10, gap: 2, marginVertical: 8, borderRadius: 5, overflow: 'hidden' },
  costLegend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
  costKey: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  costSwatch: { width: 9, height: 9, borderRadius: 2 },
  costLabel: { fontSize: 12, color: hestia.colors.stone },
  link: { fontFamily: hestia.fonts.semiBold, fontSize: 14, color: hestia.colors.emberDeep },
  note: { fontSize: 13, color: hestia.colors.muted },
  drawWrap: { gap: 6 },
  draw: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  drawText: { flex: 1, fontSize: 12, lineHeight: 18, color: hestia.colors.muted },
  drawButton: {
    minHeight: 32,
    paddingHorizontal: 10,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: hestia.colors.field,
    borderRadius: hestia.radius.control,
    backgroundColor: hestia.colors.surface,
  },
  drawLabel: { fontFamily: hestia.fonts.semiBold, fontSize: 12 },
  drawError: { fontSize: 13, color: hestia.colors.emberInk },
  pressed: { opacity: 0.7 },
});
