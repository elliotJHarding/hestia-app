import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { hestia } from '../../theme/hestia';

/** A Meals area screen: the area header owns the top inset, and no tab bar owns the bottom. */
export const MEALS_AREA_EDGES: readonly Edge[] = ['left', 'right', 'bottom'];

type ScreenProps = {
  children: ReactNode;
  /** Safe-area edges to inset. Defaults to top, left and right. */
  edges?: readonly Edge[];
  /** Pad the content column with the standard gutter. Default true. */
  padded?: boolean;
  style?: ViewStyle;
};

/**
 * The paper-background safe-area shell for a screen. The content column is
 * centred and capped at `hestia.contentMaxWidth`, so a tablet gets a readable width.
 */
export function Screen({ children, edges = ['top', 'left', 'right'], padded = true, style }: ScreenProps) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <View style={[styles.content, padded && styles.padded, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: hestia.colors.paper },
  content: { flex: 1, width: '100%', maxWidth: hestia.contentMaxWidth, alignSelf: 'center' },
  padded: { paddingHorizontal: hestia.gutter, paddingTop: hestia.spacing.md },
});
