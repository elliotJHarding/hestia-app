import { StyleSheet, View } from 'react-native';
import { type ReceiptIngestionResultDto } from '@elliotJHarding/meals-api';
import { hestia } from '../../theme/hestia';
import { AppText, Card } from '../ui';

type IngestionResultProps = {
  result: ReceiptIngestionResultDto;
};

/**
 * The post-ingest summary: a headline
 * of item count and receipt total, then one row per linked meal (flagging new
 * library meals and confidence), and a tail count of items not tied to a meal.
 */
export function IngestionResult({ result }: IngestionResultProps) {
  const itemCount = result.receipt?.groceryItems?.length ?? 0;
  const total = result.receipt?.total;
  const linkedMeals = result.linkedMeals ?? [];
  const unlinkedCount = (result.unlinkedItems ?? []).length;

  return (
    <View style={styles.section}>
      <AppText variant="heading">
        {itemCount} items ·{' '}
        {total != null ? `£${total.toFixed(2)}` : 'Receipt read'}
      </AppText>

      {linkedMeals.map((link) => (
        <Card key={`${String(link.date)}-${link.mealName}`} style={styles.meal}>
          <View style={styles.mealHead}>
            <AppText variant="bodyStrong">{link.mealName}</AppText>
            {link.newMeal ? (
              <AppText style={styles.newTag}>NEW IN LIBRARY</AppText>
            ) : null}
          </View>
          <AppText variant="caption">
            {link.ingredientsAdded ?? 0} ingredients learned
            {link.confidence ? ` · ${link.confidence} confidence` : ''}
          </AppText>
        </Card>
      ))}

      {unlinkedCount > 0 ? (
        <AppText variant="caption" style={styles.unlinked}>
          {unlinkedCount} items not linked to meals (snacks, staples, household)
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: hestia.spacing.sm,
  },
  meal: {
    gap: hestia.spacing.xs,
  },
  mealHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: hestia.spacing.sm,
  },
  newTag: {
    fontFamily: hestia.fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: hestia.colors.muted,
  },
  unlinked: {
    marginTop: hestia.spacing.xs,
  },
});
