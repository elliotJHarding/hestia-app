import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { hestia } from '../../theme/hestia';
import { HText } from '../hestia/Text';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const isoOf = (day: Date) =>
  `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;

/** The days of a month in weeks from Monday, with null for the days before the first and after the last. */
function weeksOf(month: Date): (Date | null)[][] {
  const blanks = (month.getDay() + 6) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return Array.from({ length: Math.ceil((blanks + length) / 7) }, (_, week) =>
    WEEKDAYS.map((_name, weekday) => {
      const day = week * 7 + weekday - blanks + 1;
      return day >= 1 && day <= length ? new Date(month.getFullYear(), month.getMonth(), day) : null;
    }));
}

/** One day from today on, as an ISO date. Drawn here, because the system's picker needs a new Android app. */
export function DayPicker({ label, value, onChange }: { label: string; value: string | null; onChange: (day: string | null) => void }) {
  const today = isoOf(new Date());
  const [month, setMonth] = useState(() => {
    const [year, number] = (value && value > today ? value : today).split('-').map(Number);
    return new Date(year, number - 1, 1);
  });
  const move = (months: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + months, 1));
  const isThisMonth = isoOf(month) <= today;

  return (
    <View accessibilityLabel={label} style={styles.picker}>
      <View style={styles.row}>
        <Move label="Earlier month" sign="‹" disabled={isThisMonth} onPress={() => move(-1)} />
        <HText accessibilityLiveRegion="polite" style={styles.month}>{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</HText>
        <Move label="Later month" sign="›" onPress={() => move(1)} />
      </View>
      <View style={styles.row}>{WEEKDAYS.map((name, index) => <HText key={index} style={styles.weekday}>{name}</HText>)}</View>
      {weeksOf(month).map((week, index) => (
        <View key={index} style={styles.row}>
          {week.map((day, weekday) => {
            if (!day) return <View key={weekday} style={styles.day} />;
            const iso = isoOf(day);
            const selected = iso === value;
            const isPast = iso < today;
            return (
              <Pressable
                key={weekday} accessibilityRole="button" accessibilityState={{ selected, disabled: isPast }} disabled={isPast}
                accessibilityLabel={day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                onPress={() => onChange(selected ? null : iso)} style={[styles.day, selected && styles.selected]}
              >
                <HText style={[styles.number, isPast && styles.past, selected && styles.numberSelected]}>{day.getDate()}</HText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function Move({ label, sign, disabled = false, onPress }: { label: string; sign: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={styles.day}>
      <HText style={[styles.sign, disabled && styles.past]}>{sign}</HText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  picker: {
    padding: hestia.spacing.sm, borderWidth: 1, borderColor: hestia.colors.field, borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 5, textAlign: 'center', fontFamily: hestia.fonts.semiBold, fontSize: 15 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, color: hestia.colors.muted },
  day: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: hestia.radius.field },
  selected: { backgroundColor: hestia.colors.ink },
  number: { fontSize: 15 },
  numberSelected: { fontFamily: hestia.fonts.semiBold, color: hestia.colors.surface },
  past: { color: hestia.colors.ruleSoft },
  sign: { fontSize: 22, lineHeight: 26, color: hestia.colors.emberDeep },
});
