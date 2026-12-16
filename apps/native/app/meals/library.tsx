import { useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useMeals } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { AppText, EmptyState, LoadingState, MEALS_AREA_EDGES, Screen } from '../../components/ui';
import { MealRow } from '../../components/library/MealRow';

/**
 * The meal library: a read-mostly list, in one card, of the meals that
 * ingestion has gathered, sorted alphabetically. The sort and all server
 * state come from core's `useMeals` — this screen owns only which row is
 * expanded.
 */
export default function LibraryScreen() {
  // useMeals returns the library already sorted alphabetically (the sort lives
  // in the hook's `select`), so this screen never re-sorts or re-fetches.
  const { data: meals, isLoading, isError } = useMeals();
  const [expandedId, setExpandedId] = useState<number | null>(null);

  if (isLoading) {
    return (
      <Screen edges={MEALS_AREA_EDGES}>
        <LoadingState />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen edges={MEALS_AREA_EDGES}>
        <EmptyState
          title="Could not open the library"
          message="Something went wrong while loading your meals. Try again in a moment."
        />
      </Screen>
    );
  }

  const library = meals ?? [];

  if (library.length === 0) {
    return (
      <Screen edges={MEALS_AREA_EDGES}>
        <EmptyState
          title="No meals yet"
          message="Meals that you add to the week show here."
        />
      </Screen>
    );
  }

  return (
    <Screen edges={MEALS_AREA_EDGES} padded={false}>
      <FlatList
        data={library}
        keyExtractor={(meal) => String(meal.id ?? meal.name)}
        ListHeaderComponent={<Header count={library.length} />}
        renderItem={({ item, index }) => {
          const id = item.id ?? null;
          return (
            <MealRow
              meal={item}
              isFirst={index === 0}
              isLast={index === library.length - 1}
              expanded={expandedId !== null && expandedId === id}
              onToggle={() =>
                setExpandedId((current) => (current === id ? null : id))
              }
            />
          );
        }}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

/** The count above the list. The Meals header already names the section. */
function Header({ count }: { count: number }) {
  return (
    <AppText variant="caption" style={styles.header}>
      {count} meals you cook
    </AppText>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: hestia.gutter,
    paddingTop: hestia.spacing.lg,
    paddingBottom: hestia.spacing.xxl,
  },
  header: {
    marginBottom: hestia.spacing.sm,
  },
});
