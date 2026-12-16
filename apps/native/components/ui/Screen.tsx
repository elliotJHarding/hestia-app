import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { theme } from '../../theme';

/** A Meals area screen: the area header owns the top inset, and no tab bar owns the bottom. */
export const MEALS_AREA_EDGES: readonly Edge[] = ['left', 'right', 'bottom'];

type ScreenProps = {
  children: ReactNode;
  /**
   * Safe-area edges to inset. Defaults to top/left/right — the bottom is owned
   * by the tab bar (see (tabs)/_layout.tsx), so tab screens must not also pad it.
   */
  edges?: readonly Edge[];
  /** Pad the content column with the standard horizontal gutter. Default true. */
  padded?: boolean;
  style?: ViewStyle;
};

/**
 * The paper-background safe-area shell every screen sits in.
 *
 * Centres a content column capped at `theme.layout.contentMaxWidth` so wide
 * tablets get a readable measure rather than full-bleed text, mirroring web's
 * `#root` max-width.
 */
export function Screen({
  children,
  edges = ['top', 'left', 'right'],
  padded = true,
  style,
}: ScreenProps) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <View style={[styles.content, padded && styles.padded, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: theme.layout.contentMaxWidth,
    alignSelf: 'center',
  },
  padded: {
    paddingHorizontal: theme.spacing.lg,
    // Snug top spacing under the safe-area inset — the status bar already
    // provides the breathing room above, so a small gap here keeps the screen
    // header (month, titles) from floating in a dead band.
    paddingTop: theme.spacing.sm,
  },
});
