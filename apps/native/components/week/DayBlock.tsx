import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import type { CalendarEventDto, PlanDto } from '@elliotJHarding/meals-api';
import { hestia } from '../../theme/hestia';
import { AppText, cardRowStyle } from '../ui';

type DayBlockProps = {
  date: Date;
  isToday: boolean;
  /** First row of the week card: it carries the card's top edge. */
  isFirst: boolean;
  /** Last row of the week card: it carries the card's bottom edge. */
  isLast: boolean;
  mode: 'meals' | 'calendar';
  plan?: PlanDto;
  onAdd?: (text: string) => void;
  onRemove?: (index: number) => void;
  /** Pre-grouped and sorted for this day (see eventsFor); only used in calendar mode. */
  events?: CalendarEventDto[];
};

const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const eventTime = (time: Date): string =>
  new Date(time).toLocaleTimeString('en-gb', { hour: '2-digit', minute: '2-digit', hour12: false });

/**
 * One dated day row of the week card, as in the "Meals area" mockup: a narrow
 * date column (day of week and number) and the free-text entries for that day,
 * each removable, plus an inline "Add a meal" control. The rows together draw one white card.
 *
 * A tap on "Add a meal" shows an inline input;
 * committing on submit/blur fires `onAdd`, Escape cancels. Empty trimmed text is
 * dropped without a save. The entry `key` matches web (`id ?? freeText-index`)
 * so optimistic rows with no id still key cleanly.
 */
export function DayBlock({ date, plan, isToday, isFirst, isLast, mode, onAdd, onRemove, events = [] }: DayBlockProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const commit = () => {
    const text = draft.trim();
    setDraft('');
    setAdding(false);
    if (text.length > 0) {
      onAdd?.(text);
    }
  };

  const planMeals = plan?.planMeals ?? [];

  return (
    <View style={[cardRowStyle({ isFirst, isLast }), styles.block]}>
      <View style={styles.dayLabel}>
        <AppText style={[styles.dow, isToday && styles.todayText]}>
          {DOW[date.getDay()]}
        </AppText>
        <AppText style={[styles.num, isToday && styles.todayText]}>
          {date.getDate()}
        </AppText>
        {isToday ? <View style={styles.todayUnderline} /> : null}
      </View>

      {mode === 'calendar' ? (
        <View style={styles.entries}>
          {events.map((event, index) => (
            <View
              key={`${event.name}-${index}`}
              style={[styles.eventChip, { backgroundColor: event.colour ?? hestia.colors.chip }]}
            >
              {!event.allDay && event.time != null ? (
                <AppText style={[styles.eventTime, event.textColour ? { color: event.textColour } : null]}>
                  {eventTime(event.time)}
                </AppText>
              ) : null}
              <AppText style={[styles.eventName, event.textColour ? { color: event.textColour } : null]}>
                {event.name}
              </AppText>
            </View>
          ))}
        </View>
      ) : (
      <View style={styles.entries}>
        {planMeals.map((planMeal, index) => (
          <View
            key={planMeal.id ?? `${planMeal.freeText}-${index}`}
            style={styles.entryRow}
          >
            {planMeal.meal != null ? <View style={styles.linkedDot} /> : null}
            <AppText style={styles.entryText}>
              {planMeal.freeText ?? planMeal.meal?.name}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove entry"
              hitSlop={8}
              onPress={() => onRemove?.(index)}
              style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}
            >
              <AppText style={styles.removeGlyph}>{'×'}</AppText>
            </Pressable>
          </View>
        ))}

        {adding ? (
          <View style={styles.entryRow}>
            <TextInput
              autoFocus
              value={draft}
              placeholder="What's cooking?"
              placeholderTextColor={hestia.colors.muted}
              onChangeText={setDraft}
              onBlur={commit}
              onSubmitEditing={commit}
              returnKeyType="done"
              blurOnSubmit
              style={styles.input}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setAdding(true)}
            style={({ pressed }) => [styles.addEntry, pressed && styles.addEntryPressed]}
          >
            <AppText style={styles.addLabel}>
              {planMeals.length === 0 ? '+ Add a meal' : '+ Add another'}
            </AppText>
          </Pressable>
        )}
      </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    flexDirection: 'row',
    gap: hestia.spacing.md,
    paddingVertical: 10,
  },
  dayLabel: {
    width: 36,
    paddingTop: 4,
  },
  dow: {
    fontFamily: hestia.fonts.bold,
    fontSize: 12,
    color: hestia.colors.muted,
  },
  num: {
    fontFamily: hestia.fonts.bold,
    fontSize: 17,
  },
  todayText: {
    color: hestia.colors.ink,
  },
  todayUnderline: {
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: hestia.colors.ink,
    marginTop: 2,
  },
  entries: {
    flex: 1,
    justifyContent: 'center',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hestia.spacing.sm,
    minHeight: 36,
  },
  eventChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hestia.spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginVertical: 3,
    borderRadius: hestia.radius.control,
  },
  eventTime: {
    fontFamily: hestia.fonts.semiBold,
    fontSize: 13,
  },
  eventName: {
    flex: 1,
    fontSize: 14,
  },
  linkedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: hestia.colors.muted,
  },
  entryText: {
    flex: 1,
  },
  remove: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  removePressed: {
    opacity: 0.6,
  },
  removeGlyph: {
    fontSize: 18,
    lineHeight: 18,
    color: hestia.colors.dashed,
  },
  input: {
    flex: 1,
    fontFamily: hestia.fonts.regular,
    fontSize: 15,
    color: hestia.colors.ink,
    padding: 0,
  },
  addEntry: {
    minHeight: 36,
    justifyContent: 'center',
  },
  addEntryPressed: {
    opacity: 0.6,
  },
  addLabel: {
    color: hestia.colors.muted,
  },
});
