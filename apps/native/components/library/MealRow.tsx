import { Image, Pressable, StyleSheet, View } from 'react-native';
import type { MealDto } from '@elliotJHarding/meals-api';
import { hestia } from '../../theme/hestia';
import { AppText, cardRowStyle } from '../ui';

type MealRowProps = {
  meal: MealDto;
  /** First row of the library card: it carries the card's top edge. */
  isFirst: boolean;
  /** Last row of the library card: it carries the card's bottom edge. */
  isLast: boolean;
  expanded: boolean;
  onToggle: () => void;
};

/**
 * One library entry, as a row of a white card: the meal's name and its
 * ingredient count. A tap expands it to show its details line and its ingredients.
 *
 * The details line joins the fields that are present (serves · effort · prep),
 * because ingestion builds a library meal and it may not have all of them yet.
 */
export function MealRow({ meal, isFirst, isLast, expanded, onToggle }: MealRowProps) {
  const ingredients = meal.ingredients ?? [];
  const details = [
    meal.serves != null ? `Serves ${meal.serves}` : null,
    meal.effort?.toLowerCase(),
    meal.prepTimeMinutes != null ? `${meal.prepTimeMinutes} min` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={onToggle}
      style={[cardRowStyle({ isFirst, isLast }), styles.card]}
    >
      <View style={styles.row}>
        {meal.image?.url ? <Image source={{ uri: meal.image.url }} style={styles.thumb} /> : null}
        <AppText variant={expanded ? 'bodyStrong' : 'body'} style={styles.name} numberOfLines={2}>
          {meal.name}
        </AppText>
        {ingredients.length > 0 ? (
          <AppText variant="caption">
            {ingredients.length} {ingredients.length === 1 ? 'ingredient' : 'ingredients'}
          </AppText>
        ) : null}
      </View>

      {expanded && ingredients.length > 0 ? (
        <View style={styles.ingredients}>
          {details ? (
            <AppText variant="caption" style={styles.details}>
              {details}
            </AppText>
          ) : null}
          {ingredients.map((ingredient) => (
            <AppText key={ingredient.id ?? ingredient.name} style={styles.ingredient}>
              {ingredient.name}
            </AppText>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: hestia.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hestia.spacing.md,
  },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: hestia.radius.control,
  },
  name: {
    flex: 1,
  },
  ingredients: {
    paddingTop: hestia.spacing.sm,
    gap: 2,
  },
  details: {
    marginBottom: hestia.spacing.xs,
  },
  ingredient: {
    fontSize: 14,
    color: hestia.colors.inkSoft,
  },
});
