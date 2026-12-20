import { Pressable, StyleSheet, View } from 'react-native';
import { Calendar, Meal } from '../ui';
import { hestia } from '../../theme/hestia';

export type WeekMode = 'meals' | 'calendar';

/**
 * The floating bottom-centre switch of the week: meals (default) or calendar. The empty area
 * passes touches through (box-none), so only the pill itself is interactive.
 */
export function WeekModeSwitch({ mode, onChange }: { mode: WeekMode; onChange: (mode: WeekMode) => void }) {
  return (
    <View style={styles.modeSwitch} pointerEvents="box-none">
      <View style={styles.modeSwitchPill}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show meals"
          accessibilityState={{ selected: mode === 'meals' }}
          onPress={() => onChange('meals')}
          style={[styles.modeButton, mode === 'meals' && styles.modeButtonActive]}
        >
          <Meal size={20} color={mode === 'meals' ? hestia.colors.ink : hestia.colors.muted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show calendar"
          accessibilityState={{ selected: mode === 'calendar' }}
          onPress={() => onChange('calendar')}
          style={[styles.modeButton, mode === 'calendar' && styles.modeButtonActive]}
        >
          <Calendar size={20} color={mode === 'calendar' ? hestia.colors.ink : hestia.colors.muted} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modeSwitch: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: hestia.spacing.xl,
    alignItems: 'center',
  },
  // The same segmented control as the Meals sections, floating over the week.
  modeSwitchPill: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: hestia.radius.field,
    backgroundColor: hestia.colors.chip,
    borderColor: hestia.colors.rule,
    borderWidth: 1,
  },
  modeButton: {
    width: 56,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: hestia.radius.control,
  },
  modeButtonActive: {
    backgroundColor: hestia.colors.surface,
  },
});
