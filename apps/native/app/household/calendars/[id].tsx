import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useCalendarManagement, useChangeCalendarNote, type CalendarNote, type CalendarUse } from '@meals_client/core';
import { USE_LABEL } from '../../../components/calendar/calendarUse';
import { DetailScreen } from '../../../components/hestia/DetailScreen';
import { CheckIcon } from '../../../components/hestia/icons';
import { Card } from '../../../components/hestia/Row';
import { HText } from '../../../components/hestia/Text';
import { messageOf } from '../../../components/profile/messageOf';
import { Button, TextField } from '../../../components/ui';
import { hestia } from '../../../theme/hestia';

/** What Hestia does with one calendar, and what the calendar is for. What the member saves here, the agent cannot change. */
export default function CalendarUseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: management, isLoading } = useCalendarManagement();
  const calendar = management?.calendars.find((candidate) => candidate.id === id);
  return (
    <DetailScreen title={calendar?.name ?? 'Calendar'} home="/household/calendar">
      {calendar ? <EditCalendar calendar={calendar} /> : null}
      {isLoading ? <ActivityIndicator color={hestia.colors.ember} /> : null}
      {!calendar && !isLoading ? <HText>No longer available.</HText> : null}
    </DetailScreen>
  );
}

const USES: CalendarUse[] = ['EVENTS', 'READ_ONLY', 'IGNORED'];

function EditCalendar({ calendar }: { calendar: CalendarNote }) {
  const router = useRouter();
  const change = useChangeCalendarNote();
  const [use, setUse] = useState(calendar.use);
  const [purpose, setPurpose] = useState(calendar.purpose ?? '');

  // Hestia cannot add events to a calendar that the member cannot edit, for example public holidays.
  const uses = USES.filter((one) => one !== 'EVENTS' || calendar.canAddEvents || calendar.use === 'EVENTS');
  const changed = use !== calendar.use || purpose.trim() !== (calendar.purpose ?? '');
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/household/calendar'));
  const save = () => {
    if (use && changed && !change.isPending) {
      change.mutate({ id: calendar.id, use, purpose: purpose.trim() || null }, { onSuccess: goBack });
    }
  };

  return (
    <View style={styles.form}>
      <Card label="What Hestia does with it">
        <View role="radiogroup">
          {uses.map((one) => (
            <UseOption key={one} label={USE_LABEL[one]} chosen={one === use} onChoose={() => setUse(one)} />
          ))}
        </View>
      </Card>
      {use === 'IGNORED' ? null : (
        <TextField label="What it’s for" accessibilityLabel="What it’s for" placeholder="School and family events" multiline
          maxLength={500} value={purpose} onChangeText={setPurpose} />
      )}
      <Button label="Save" onPress={save} loading={change.isPending} disabled={!use || !changed} />
      {change.isError ? (
        <HText accessibilityRole="alert" style={styles.error}>{messageOf(change.error, 'Couldn’t save. Please try again.')}</HText>
      ) : null}
    </View>
  );
}

function UseOption({ label, chosen, onChoose }: { label: string; chosen: boolean; onChoose: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={chosen}
      onPress={onChoose}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <HText style={[styles.label, chosen && styles.chosen]}>{label}</HText>
      {chosen ? <CheckIcon size={18} color={hestia.colors.emberDeep} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: { gap: hestia.spacing.lg },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: hestia.colors.ruleSoft,
  },
  label: { fontSize: 15, lineHeight: 20 },
  chosen: { fontFamily: hestia.fonts.semiBold },
  pressed: { opacity: 0.7 },
  error: { fontSize: 13, color: hestia.colors.problem },
});
