import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { BookingKind } from '@meals_client/core';
import { hestiaColors } from '../../theme/hestia';

const SHAPES: Record<BookingKind, string[]> = {
  // A route from one place to the next: a plane is wrong for a drive.
  TRAVEL: ['M8 18a2 2 0 11-4 0 2 2 0 014 0z', 'M20 6a2 2 0 11-4 0 2 2 0 014 0z', 'M8 18h7a3 3 0 000-6H9a3 3 0 010-6h7'],
  // A bed.
  STAY: ['M3.5 18V6', 'M3.5 15h17v3', 'M20.5 15v-2.5a3 3 0 00-3-3H10V15', 'M6.8 11.6h.1'],
  CAR: ['M4 16v-3.5l2-5h12l2 5V16z', 'M4 12.5h16', 'M7 16v2M17 16v2'],
  // A star.
  ACTIVITY: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z'],
};

export function BookingIcon({ kind, size = 20, color = hestiaColors.stone }: { kind: BookingKind; size?: number; color?: ColorValue }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {SHAPES[kind].map((d) => (
        <Path key={d} d={d} stroke={color} fill="none" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}
