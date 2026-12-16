import { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { hestia } from '../../theme/hestia';

type CardProps = {
  children: ReactNode;
  style?: ViewStyle;
};

/** A white surface with a rule border: the container for grouped content. */
export function Card({ children, style }: CardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/**
 * The style for one row of a list that draws as a single card, for a list
 * (a FlatList) that cannot sit inside a Card. The first row carries the top
 * edge, the last row the bottom edge, and a soft rule divides the rows.
 */
export function cardRowStyle(position: { isFirst: boolean; isLast: boolean }) {
  return [styles.row, position.isFirst ? styles.rowFirst : styles.rowDivided, position.isLast && styles.rowLast];
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: hestia.colors.surface,
    borderColor: hestia.colors.rule,
    borderWidth: 1,
    borderRadius: hestia.radius.card,
    padding: 14,
  },
  row: {
    paddingHorizontal: 14,
    backgroundColor: hestia.colors.surface,
    borderColor: hestia.colors.rule,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  rowFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: hestia.radius.card,
    borderTopRightRadius: hestia.radius.card,
  },
  rowDivided: {
    borderTopColor: hestia.colors.ruleSoft,
    borderTopWidth: 1,
  },
  rowLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: hestia.radius.card,
    borderBottomRightRadius: hestia.radius.card,
  },
});
