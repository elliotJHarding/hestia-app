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
  carDateTone,
  carFacts,
  financeDistance,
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
import { CoverIcon, GaugeIcon, MotIcon, RoadTaxIcon, WarningIcon } from '../../../components/cars/icons';
import { Plate } from '../../../components/cars/parts';
import { shortDate } from '../../../components/hestia/dates';
import { CostBar } from '../../../components/hestia/CostSummary';
import { Card, Mark, Row } from '../../../components/hestia/Row';
import { policyState } from '../../../components/insurance/policyStatus';
import { TodoIcon } from '../../../components/todos/TodoIcon';
import { NeedsYou } from '../../../components/todos/TodoRow';
import { todosOfCar } from '../../../components/todos/todos';
import { AreaIcon, BackIcon, BillsIcon } from '../../../components/hestia/icons';
import { HText } from '../../../components/hestia/Text';
import { contentColumn, hestia } from '../../../theme/hestia';

/** One car: its picture, what needs a member, what the car needs and when, and what it costs. */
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
  const policyName = (policyId: string | null) => policies?.find((policy) => policy.id === policyId)?.name ?? null;

  return (
    <>
      <CarHero vehicle={vehicle} />
      <NeedsYou
        todos={todosOfCar(todos, vehicle.id, policies)}
        aboutOf={(todo) => policyName(todo.policyId)}
        openOf={(todo) => (todo.policyId ? () => router.push({ pathname: '/insurance/[id]', params: { id: todo.policyId! } }) : undefined)}
      />
      <CarNeeds vehicle={vehicle} insurance={insurance} breakdown={breakdown} />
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

/** What the car needs, each on one row: how long it is good for, and what it costs or who covers it. */
function CarNeeds({ vehicle, insurance, breakdown }: {
  vehicle: Vehicle;
  insurance: InsurancePolicy | null;
  breakdown: InsurancePolicy | null;
}) {
  const router = useRouter();
  const editCar = () => router.push({ pathname: '/cars/edit', params: { id: vehicle.id } });
  const open = (policy: InsurancePolicy) => () => router.push({ pathname: '/insurance/[id]', params: { id: policy.id } });
  const breakdownState = breakdown ? policyState(breakdown) : null;
  const tax = [
    vehicle.roadTaxYearly ? `${pounds(vehicle.roadTaxYearly)} a year` : null,
    vehicle.roadTaxDirectDebit === true ? 'Direct Debit' : vehicle.roadTaxDirectDebit === false ? 'not Direct Debit' : null,
  ];
  return (
    <Card label="What the car needs">
      <DateRow icon={<RoadTaxIcon size={20} color={hestia.colors.stone} />} carDate={roadTaxDate(vehicle)} detail={joined(tax)} onPress={editCar} />
      <DateRow icon={<MotIcon size={20} color={hestia.colors.stone} />} carDate={motDate(vehicle)} onPress={editCar}>
        <Advisories text={vehicle.motAdvisories ?? null} />
      </DateRow>
      <InsuranceRow vehicle={vehicle} insurance={insurance} />
      <ServiceRow vehicle={vehicle} onPress={editCar} />
      {breakdown && breakdownState ? (
        <Row
          mark={<Mark logo={breakdown.provider} icon={<WarningIcon size={20} color={hestia.colors.stone} />} />}
          title="Breakdown cover"
          detail={breakdown.provider ?? breakdown.name}
          state={breakdownState.text}
          tone={breakdownState.tone}
          onPress={open(breakdown)}
        />
      ) : null}
    </Card>
  );
}

const joined = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ') || null;

/** A date the car needs, and where the date came from. A tap opens the form to correct it. */
function DateRow({ icon, carDate, detail, onPress, children }: {
  icon: ReactNode;
  carDate: CarDate;
  detail?: string | null;
  onPress: () => void;
  children?: ReactNode;
}) {
  return (
    <Row
      mark={<Mark icon={icon} />}
      title={carDate.label}
      detail={detail}
      note={sourceText(carDate.source, carDate.basis)}
      state={untilText(carDate)}
      tone={carDateTone(carDate)}
      onPress={onPress}
      accessibilityHint="Correct this date"
    >
      {children}
    </Row>
  );
}

/** The insurer and who can drive. The policy screen has the policy number and the claims number. */
function InsuranceRow({ vehicle, insurance }: { vehicle: Vehicle; insurance: InsurancePolicy | null }) {
  const router = useRouter();
  const carDate = insuranceDate(vehicle, insurance);
  const { status } = carDate;
  // A payment problem or a cover that is not confirmed hides the date, so the date goes under the insurer.
  const renews = status.tone === 'PROBLEM' && status.date && (status.days ?? -1) >= 0 ? `renews ${shortDate(status.date)}` : null;
  const drivers = insurance?.namedDrivers ? `for ${insurance.namedDrivers}` : null;
  return (
    <Row
      mark={<Mark logo={insurance?.provider} icon={<CoverIcon size={20} color={hestia.colors.stone} />} />}
      title="Insurance"
      detail={insurance ? joined([insurance.provider ?? insurance.name, drivers, renews]) : 'No policy names this car yet. Add one.'}
      note={sourceText(carDate.source, carDate.basis)}
      state={untilText(carDate)}
      tone={carDateTone(carDate)}
      onPress={() => router.push(insurance ? { pathname: '/insurance/[id]', params: { id: insurance.id } } : '/insurance/edit')}
    />
  );
}

function ServiceRow({ vehicle, onPress }: { vehicle: Vehicle; onPress: () => void }) {
  const service = serviceDate(vehicle);
  const tone = carDateTone(service);
  const last = vehicle.lastService;
  const lastText = joined([last?.on ? shortDate(last.on) : null, last?.mileageKm != null ? km(last.mileageKm) : null, last?.garage]);
  const due = [vehicle.serviceDue ? shortDate(vehicle.serviceDue) : null, vehicle.serviceDueKm !== null ? km(vehicle.serviceDueKm) : null]
    .filter(Boolean)
    .join(' or ');
  return (
    <Row
      mark={<Mark icon={<TodoIcon kind="SERVICE" bare size={20} color={hestia.colors.stone} />} />}
      title="Service"
      detail={lastText ? `Last one ${lastText}` : null}
      note={sourceText(service.source, service.basis)}
      state={due ? `${tone === 'problem' ? 'Was due' : 'Due'} ${due}` : 'Not known'}
      tone={tone}
      onPress={onPress}
    />
  );
}

/** What the last MOT test told the member to watch, under the MOT. */
function Advisories({ text }: { text: string | null }) {
  const advisories = (text ?? '').split('\n').map((line) => line.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
  if (advisories.length === 0) return null;
  return (
    <View style={styles.advisories}>
      {advisories.map((advisory) => (
        <HText key={advisory} style={styles.advisory}>{`Watch: ${advisory}`}</HText>
      ))}
    </View>
  );
}

/** The distance on the clock, the finance, and what the car costs to run. */
function Money({ vehicle, insurance, breakdown }: {
  vehicle: Vehicle;
  insurance: InsurancePolicy | null;
  breakdown: InsurancePolicy | null;
}) {
  const costs = runningCosts(vehicle, insurance, breakdown);
  const total = costs.reduce((sum, cost) => sum + cost.pounds, 0);
  const { finance, mileageKm, mileageOn } = vehicle;
  const distance = financeDistance(vehicle);
  if (mileageKm === null && !finance && costs.length === 0) return null;
  return (
    <Card label="Distance and money">
      {mileageKm !== null ? (
        <Row
          mark={<Mark icon={<GaugeIcon />} />}
          title={`${km(mileageKm)} on the clock`}
          detail={mileageOn ? `Read ${shortDate(mileageOn)}` : null}
        />
      ) : null}
      {finance ? (
        <Row
          mark={<Mark logo={finance.lender} icon={<AreaIcon name="money" size={20} color={hestia.colors.stone} />} />}
          title={finance.kind ? `${finance.kind} finance` : 'Finance'}
          detail={finance.lender}
          note={finance.finalPayment ? `Final payment ${pounds(finance.finalPayment)}` : null}
          value={finance.monthlyPayment !== null ? `${pounds(finance.monthlyPayment)} a month` : null}
          state={finance.endsOn ? `Ends ${shortDate(finance.endsOn)}` : null}
        >
          {distance ? <FinanceDistance {...distance} /> : null}
        </Row>
      ) : null}
      {costs.length > 0 ? (
        <Row mark={<Mark icon={<BillsIcon size={20} color={hestia.colors.stone} />} />} title={`${pounds(total)} a year to run`}>
          <CostBar costs={costs} />
        </Row>
      ) : null}
    </Card>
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
    <View>
      <HText style={styles.distance}>{`${km(drivenKm)} driven of the ${km(limitKm)} it allows`}</HText>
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
  advisories: { gap: 2, marginLeft: 52 },
  advisory: { fontSize: 13, lineHeight: 18, color: hestia.colors.inkSoft },
  distance: { fontSize: 13 },
  distanceBar: { height: 8, marginTop: 8, marginBottom: 5, borderRadius: 4, backgroundColor: hestia.colors.ruleSoft },
  distanceFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
  todayMark: { position: 'absolute', top: -3, width: 2, height: 14, backgroundColor: hestia.colors.stone },
  caption: { fontSize: 12, lineHeight: 17, color: hestia.colors.muted },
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
