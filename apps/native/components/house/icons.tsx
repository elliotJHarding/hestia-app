import type { ComponentType } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { hestiaColors } from '../../theme/hestia';

/** The icons of the House screens, drawn as in the House mockups. */

type IconProps = { size?: number; color?: ColorValue };

const line = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** A flame over a line: the boiler, and gas. */
export function FlameIcon({ size = 18, color = hestiaColors.stone }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3c.5 2.5 4 4.3 4 8.5a4 4 0 01-8 0c0-1.9 1-3.2 1.8-4 .2 1.5.8 2.3 1.6 2.6C11 7.6 11.6 5 12 3z" stroke={color} {...line} />
      <Path d="M6 21h12" stroke={color} {...line} />
    </Svg>
  );
}

/** A lightning bolt: the electrics, and a power cut. */
export function BoltIcon({ size = 18, color = hestiaColors.stone }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M13 3L5 13h6l-1 8 8-10h-6z" stroke={color} {...line} />
    </Svg>
  );
}

/** A drop: water, and the stopcock. */
export function DropIcon({ size = 18, color = hestiaColors.stone }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" stroke={color} {...line} />
    </Svg>
  );
}

function AlarmIcon({ size = 18, color = hestiaColors.stone }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={8} stroke={color} {...line} />
      <Circle cx={12} cy={12} r={2.5} stroke={color} {...line} />
    </Svg>
  );
}

function ChimneyIcon({ size = 18, color = hestiaColors.stone }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 4h12M8 4v5l-2 11h12L16 9V4" stroke={color} {...line} />
    </Svg>
  );
}

/** A clipboard with a tick: any other check. */
function ClipboardIcon({ size = 18, color = hestiaColors.stone }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9 4h6v3H9z" stroke={color} {...line} />
      <Path d="M7 5.5H5.5v15h13v-15H17M9 13.5l2 2 4-4" stroke={color} {...line} />
    </Svg>
  );
}

/** The icon of a safety check, from its name: the boiler, the alarms, the electrics or the chimney. */
const CHECK_ICONS: [RegExp, ComponentType<IconProps>][] = [
  [/boiler|gas|heating/i, FlameIcon],
  [/alarm|smoke|carbon|\bco\b/i, AlarmIcon],
  [/electric|wiring|eicr|fuse/i, BoltIcon],
  [/chimney|sweep|flue/i, ChimneyIcon],
  [/water|leak|drain|stopcock/i, DropIcon],
];

export function CheckItemIcon({ name, ...props }: IconProps & { name: string }) {
  const Icon = CHECK_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? ClipboardIcon;
  return <Icon {...props} />;
}

/** The shapes of the common appliances. Any other one is a plug. */
const APPLIANCE_SHAPES: [RegExp, string][] = [
  [/wash|dryer|tumble/i, 'M5 3.5h14v17H5zM5 7.5h14M12 17.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z'],
  [/fridge|freezer/i, 'M7 3h10v18H7zM7 10h10M9.5 6v1.5M9.5 12.5V15'],
  [/oven|cooker|hob|microwave/i, 'M4 4h16v16H4zM4 8.5h16M7.5 12h9v5h-9zM8 6.2v.01M12 6.2v.01M16 6.2v.01'],
  [/\btv\b|television/i, 'M3.5 6h17v11h-17zM8 20.5h8'],
];
const PLUG = 'M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 01-11 0zM12 16.5V21';

/** The icon of an appliance, from its name, for a make with no logo. */
export function ApplianceIcon({ name, size = 18, color = hestiaColors.stone }: IconProps & { name: string }) {
  if (/boiler|heating/i.test(name)) return <FlameIcon size={size} color={color} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={APPLIANCE_SHAPES.find(([pattern]) => pattern.test(name))?.[1] ?? PLUG} stroke={color} {...line} />
    </Svg>
  );
}
