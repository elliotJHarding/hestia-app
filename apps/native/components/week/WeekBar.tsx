import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, ChevronLeft, ChevronRight } from '../ui';
import { addDays, mondayOf, weeksBetween } from './dates';
import { hestia } from '../../theme/hestia';

type WeekBarProps = {
  /** Monday of the week being shown. */
  weekStart: Date;
  /** Offer a way back to this week: false when the visible week already contains today. */
  showToday: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
};

/**
 * The fixed bar above the swipeable weeks, as in the "Meals area" mockup:
 * previous and next chevrons around the date range, with the week's distance
 * from today below it ("Next week"). Away from this week, a tap on the centre goes back to it.
 */
export function WeekBar({ weekStart, showToday, onPrev, onNext, onToday }: WeekBarProps) {
  return (
    <View style={styles.bar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={onPrev} style={styles.arrow}>
        <ChevronLeft size={20} color={hestia.colors.ink} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={showToday ? 'Go to this week' : undefined}
        disabled={!showToday}
        onPress={onToday}
        style={styles.centre}
      >
        <AppText style={styles.range}>{rangeLabel(weekStart)}</AppText>
        <AppText style={styles.relative}>
          {relativeLabel(weekStart)}
          {showToday ? <AppText style={styles.todayLink}> · Go to today</AppText> : null}
        </AppText>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Next week" onPress={onNext} style={styles.arrow}>
        <ChevronRight size={20} color={hestia.colors.ink} />
      </Pressable>
    </View>
  );
}

/** "21 – 27 Dec", or "29 Dec – 4 Jan" when the week crosses a month. */
function rangeLabel(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  const dayMonth = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const start = weekStart.getMonth() === weekEnd.getMonth() ? String(weekStart.getDate()) : dayMonth(weekStart);
  return `${start} – ${dayMonth(weekEnd)}`;
}

function relativeLabel(weekStart: Date): string {
  const offset = weeksBetween(mondayOf(new Date()), weekStart);
  if (offset === 0) return 'This week';
  if (offset === 1) return 'Next week';
  if (offset === -1) return 'Last week';
  return offset > 0 ? `In ${offset} weeks` : `${-offset} weeks ago`;
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: hestia.spacing.md },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  centre: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  range: { fontFamily: hestia.fonts.bold, fontSize: 17 },
  relative: { fontSize: 12, color: hestia.colors.muted },
  todayLink: { fontSize: 12, fontFamily: hestia.fonts.semiBold, color: hestia.colors.emberDeep },
});
