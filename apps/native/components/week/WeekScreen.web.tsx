import { useState } from 'react';
import { formatDate } from '@meals_client/core';
import { MEALS_AREA_EDGES, Screen } from '../ui';
import { WeekBar } from './WeekBar';
import { WeekList } from './WeekList';
import { WeekModeSwitch, type WeekMode } from './WeekModeSwitch';
import { addDays, mondayOf } from './dates';

/**
 * The Plan screen of the Meals area on the web. react-native-pager-view has no web build,
 * so the week changes with the WeekBar arrows instead of a swipe.
 */
export default function WeekScreenWeb() {
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [mode, setMode] = useState<WeekMode>('meals');
  const thisWeek = mondayOf(new Date());

  return (
    <Screen edges={MEALS_AREA_EDGES}>
      <WeekBar
        weekStart={weekStart}
        showToday={formatDate(weekStart) !== formatDate(thisWeek)}
        onPrev={() => setWeekStart((week) => addDays(week, -7))}
        onNext={() => setWeekStart((week) => addDays(week, 7))}
        onToday={() => setWeekStart(thisWeek)}
      />
      <WeekList weekStart={weekStart} mode={mode} />
      <WeekModeSwitch mode={mode} onChange={setMode} />
    </Screen>
  );
}
