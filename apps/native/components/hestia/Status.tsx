import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { StatusView } from '@meals_client/core';
import { hestia } from '../../theme/hestia';

/**
 * The calm status language of the Cars and Insurance areas: colour only for an exception.
 * ok is a small grey check on plain text; soon is an ember dot; problem is a red dot; unknown is a hollow ring.
 */
export type StatusTone = 'ok' | 'soon' | 'problem' | 'unknown';

const TONES: Record<StatusView['tone'], StatusTone> = { OK: 'ok', SOON: 'soon', PROBLEM: 'problem', UNKNOWN: 'unknown' };

/** The tone of a state from the server's one status rule. The app never works out a tone itself. */
export const toneOf = (status: StatusView | null | undefined): StatusTone => (status ? TONES[status.tone] : 'unknown');

/** The colour of the words next to a mark. ok and unknown stay plain. */
export const STATUS_INK: Record<StatusTone, string> = {
  ok: hestia.colors.ink,
  soon: hestia.colors.emberDeep,
  problem: hestia.colors.problem,
  unknown: hestia.colors.muted,
};

export function StatusMark({ tone, size = 14 }: { tone: StatusTone; size?: number }) {
  if (tone === 'ok') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel="OK">
        <Path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke={hestia.colors.stoneLight}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (tone === 'unknown') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel="Not known">
        <Circle cx={12} cy={12} r={6} stroke={hestia.colors.field} strokeWidth={2.5} fill="none" />
      </Svg>
    );
  }
  return (
    <View
      accessibilityLabel={tone === 'soon' ? 'Soon' : 'Problem'}
      style={[styles.dotWrap, { width: size, height: size }]}
    >
      <View style={[styles.dot, { backgroundColor: tone === 'soon' ? hestia.colors.ember : hestia.colors.problem }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  dotWrap: { alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
