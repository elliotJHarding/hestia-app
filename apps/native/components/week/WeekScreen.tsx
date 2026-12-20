import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view';
import { formatDate } from '@meals_client/core';

import { MEALS_AREA_EDGES, Screen } from '../ui';
import { WeekBar } from './WeekBar';
import { WeekList } from './WeekList';
import { WeekModeSwitch, type WeekMode } from './WeekModeSwitch';
import { addDays, mondayOf, weeksBetween } from './dates';

// A fixed set of week pages mounted once, centred on the reference week. HALF
// weeks of swipe in each direction is far beyond any realistic use of a meal
// planner, so the window never has to slide — which is what lets navigation be
// purely declarative: `activeIndex` is the single source of truth and the pager
// position follows it, with no imperative recentre/snap reconciliation.
const HALF = 26;
const SLOTS = 2 * HALF + 1;

// Only the active page and its immediate neighbours mount a WeekList (each owns
// a per-week query); every other slot is a same-size empty View. pager-view
// mounts all children, so this — not the slot count — is what bounds the number
// of in-flight week queries to ~3. Neighbours are pre-mounted, so the page you
// swipe to is already populated on arrival.
const RENDER_RADIUS = 1;

/**
 * The Plan screen of the Meals area. A fixed WeekBar (date range and week
 * controls) sits above a horizontally swipeable body of weeks.
 *
 * Swipe is a `PagerView` over a fixed window of weeks centred on the week the
 * screen mounted in. `activeIndex` tracks the visible page and is the only
 * state; the chevrons and "Go to today" drive the pager with `setPage`, whose
 * `onPageSelected` echo simply updates `activeIndex`. There is no anchor,
 * recentre, or programmatic-snap suppression — navigation is fully declarative,
 * so "today" lands deterministically. Each page is a `WeekList` owning its own
 * per-week query; off-window pages render empty until swiped near.
 */
export default function WeekScreen() {
  // Fixed at mount: the centre of the window. Week for slot i is this plus
  // (i - HALF) weeks. mondayOf keeps it aligned with the per-week query keys.
  const [referenceMonday] = useState(() => mondayOf(new Date()));
  const [activeIndex, setActiveIndex] = useState(HALF);
  // Screen-level so it survives page swipes (each WeekList is memoised per week);
  // defaults to meals and is not persisted across reload.
  const [mode, setMode] = useState<WeekMode>('meals');
  const pagerRef = useRef<PagerView>(null);

  const pages = useMemo(
    () => Array.from({ length: SLOTS }, (_, i) => addDays(referenceMonday, (i - HALF) * 7)),
    [referenceMonday],
  );

  // Recomputed each render so a midnight rollover into a new week during a long
  // session still points "today" at the right slot.
  const todayIndex = HALF + weeksBetween(referenceMonday, mondayOf(new Date()));
  const visibleWeek = pages[activeIndex];

  const onPageSelected = (event: PagerViewOnPageSelectedEvent) => {
    setActiveIndex(event.nativeEvent.position);
  };

  return (
    <Screen edges={MEALS_AREA_EDGES}>
      <WeekBar
        weekStart={visibleWeek}
        showToday={activeIndex !== todayIndex}
        onPrev={() => pagerRef.current?.setPage(activeIndex - 1)}
        onNext={() => pagerRef.current?.setPage(activeIndex + 1)}
        onToday={() => pagerRef.current?.setPage(todayIndex)}
      />
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={HALF}
        onPageSelected={onPageSelected}
      >
        {pages.map((pageWeek, i) => (
          <View key={formatDate(pageWeek)} style={styles.pageHost}>
            {Math.abs(i - activeIndex) <= RENDER_RADIUS ? (
              <WeekList weekStart={pageWeek} mode={mode} />
            ) : null}
          </View>
        ))}
      </PagerView>

      <WeekModeSwitch mode={mode} onChange={setMode} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pager: {
    flex: 1,
  },
  pageHost: {
    flex: 1,
  },
});
