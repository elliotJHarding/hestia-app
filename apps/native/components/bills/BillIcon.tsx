import Svg, { Circle, Path } from 'react-native-svg';
import type { BillKind } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { AreaIcon } from '../hestia/icons';
import { BoltIcon, DropIcon } from '../house/icons';

const line = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const SHAPES: Partial<Record<BillKind, string>> = {
  // A town hall.
  COUNCIL_TAX: 'M4 9l8-5 8 5zM5 20h14M7 9v8M12 9v8M17 9v8',
  BROADBAND: 'M4 10a12 12 0 0116 0M7 13.5a7.5 7.5 0 0110 0M12 18v.01',
  MOBILE: 'M8 3h8v18H8zM11 18h2',
  TV_LICENCE: 'M3.5 6h17v11h-17zM8 20.5h8',
  SUBSCRIPTION: 'M10 9l5 3-5 3z',
};

/** What a bill is for, for a row whose provider has no logo. */
export function BillIcon({ kind, size = 20 }: { kind: BillKind; size?: number }) {
  const color = hestia.colors.stone;
  if (kind === 'MORTGAGE' || kind === 'RENT') return <AreaIcon name="home" size={size} color={color} />;
  if (kind === 'ENERGY') return <BoltIcon size={size} color={color} />;
  if (kind === 'WATER') return <DropIcon size={size} color={color} />;
  const shape = SHAPES[kind];
  if (!shape) return <AreaIcon name="money" size={size} color={color} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'SUBSCRIPTION' ? <Circle cx={12} cy={12} r={8.5} stroke={color} {...line} /> : null}
      <Path d={shape} stroke={color} {...line} />
    </Svg>
  );
}
