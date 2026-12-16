import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { hestiaColors } from '../../theme/hestia';

type IconProps = { size?: number; color?: ColorValue };

const FLAME_PATH =
  'M12 2.5c.6 3 4.8 5.2 4.8 10.3a4.8 4.8 0 01-9.6 0c0-2.3 1.2-3.8 2.2-4.8.2 1.8 1 2.8 2 3.2-.5-3 .1-6.2.6-8.7z';

/**
 * The flame mark: the agent. Filled when it is the Home tab icon or when the agent
 * is working; an outline when the agent is idle.
 */
export function FlameMark({ size = 24, filled = true, color = hestiaColors.ember }: IconProps & { filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={FLAME_PATH}
        fill={filled ? color : 'none'}
        stroke={filled ? 'none' : color}
        strokeWidth={2}
      />
    </Svg>
  );
}

export function HomeTabIcon({ size = 24, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={FLAME_PATH} fill={hestiaColors.ember} />
      <Path d="M5 21h14" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}

const line = { fill: 'none', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function ChatIcon({ size = 24, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 5h16v11H10l-4 3.5V16H4z" stroke={color} {...line} />
    </Svg>
  );
}

export function HouseholdIcon({ size = 24, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={9} cy={8} r={3} stroke={color} {...line} />
      <Circle cx={17} cy={9.5} r={2.3} stroke={color} {...line} />
      <Path d="M3.5 19c.5-3 2.7-5 5.5-5s5 2 5.5 5M15 14.2c2.6-.3 4.8 1.4 5.5 4.8" stroke={color} {...line} />
    </Svg>
  );
}

export function BackIcon({ size = 18, color = hestiaColors.emberDeep }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M15 6l-6 6 6 6" stroke={color} {...line} strokeWidth={2} />
    </Svg>
  );
}

export function SendIcon({ size = 18, color = hestiaColors.surface }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 19V5M5 12l7-7 7 7" stroke={color} {...line} strokeWidth={2.2} />
    </Svg>
  );
}

export function CalendarIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3.5} y={5} width={17} height={15} rx={2} stroke={color} {...line} />
      <Path d="M3.5 10h17M8 3v4M16 3v4" stroke={color} {...line} />
    </Svg>
  );
}

export function MealsIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 11h16v2a6 6 0 01-6 6h-4a6 6 0 01-6-6z" stroke={color} {...line} />
      <Path d="M2.5 11h19M9 4c-.8 1 .8 2 0 3M13 4c-.8 1 .8 2 0 3" stroke={color} {...line} />
    </Svg>
  );
}

export function CarsIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 16v-3l2.2-5h13.6L21 13v3z" stroke={color} {...line} />
      <Circle cx={7.5} cy={16.5} r={1.8} stroke={color} {...line} />
      <Circle cx={16.5} cy={16.5} r={1.8} stroke={color} {...line} />
    </Svg>
  );
}

export function InsuranceIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z" stroke={color} {...line} />
    </Svg>
  );
}

export function SchoolIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2 9l10-5 10 5-10 5z" stroke={color} {...line} />
      <Path d="M6 11v5c3 2 9 2 12 0v-5" stroke={color} {...line} />
    </Svg>
  );
}
