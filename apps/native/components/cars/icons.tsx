import { StyleSheet, View, type ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { DateSource } from '@meals_client/core';
import { hestiaColors } from '../../theme/hestia';

/** The icons of the Cars screens, drawn as in the Cars mockups. */

type IconProps = { size?: number; color?: ColorValue };

const line = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function RoadTaxIcon({ size = 16, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={8.5} stroke={color} {...line} strokeWidth={2} />
      <Path d="M8 12h8M8 9h8M8 15h5" stroke={color} {...line} strokeWidth={2} />
    </Svg>
  );
}

export function MotIcon({ size = 16, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M14.5 5.5a4 4 0 00-5 5L4 16v4h4l5.5-5.5a4 4 0 005-5l-2.5 2.5-3-3z" stroke={color} {...line} strokeWidth={2} />
    </Svg>
  );
}

export function CoverIcon({ size = 16, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" stroke={color} {...line} strokeWidth={2} />
    </Svg>
  );
}

/** A warning triangle: "Broken down?", a recall, and the call 999 card. */
export function WarningIcon({ size = 18, color = hestiaColors.problem }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3l9.5 17h-19z" stroke={color} {...line} strokeWidth={2} />
      <Path d="M12 10v4M12 17v.5" stroke={color} {...line} strokeWidth={2} />
    </Svg>
  );
}

/** A dial with a needle: the distance on the clock. */
export function GaugeIcon({ size = 20, color = hestiaColors.stone }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4.5 16a7.5 7.5 0 1115 0M12 16l3.5-4.5M3.5 19.5h17" stroke={color} {...line} />
    </Svg>
  );
}

export function PhoneIcon({ size = 26, color = hestiaColors.surface }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"
        stroke={color}
        {...line}
        strokeWidth={2}
      />
    </Svg>
  );
}

export function MailIcon({ size = 13, color = hestiaColors.muted }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={5} width={18} height={14} rx={2} stroke={color} {...line} />
      <Path d="M3.5 6l8.5 7 8.5-7" stroke={color} {...line} />
    </Svg>
  );
}

export function PersonIcon({ size = 13, color = hestiaColors.muted }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={8} r={3.5} stroke={color} {...line} />
      <Path d="M5 20c.6-3.6 3.4-6 7-6s6.4 2.4 7 6" stroke={color} {...line} />
    </Svg>
  );
}

function RecordIcon({ size = 13, color = hestiaColors.muted }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={5} y={3} width={14} height={18} rx={2} stroke={color} {...line} />
      <Path d="M9 8h6M9 12h6M9 16h3" stroke={color} {...line} />
    </Svg>
  );
}

/** The dashed ring that marks an estimated date. */
export function EstimateRing({ size = 8, color = hestiaColors.muted }: { size?: number; color?: ColorValue }) {
  return <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderColor: color }]} />;
}

/** Where a date or number came from: an email, a member, an estimate or a government record. */
export function SourceIcon({ source, color = hestiaColors.muted }: { source: DateSource | null; color?: ColorValue }) {
  switch (source) {
    case 'ESTIMATED':
      return <EstimateRing color={color} />;
    case 'MEMBER':
      return <PersonIcon color={color} />;
    case 'DVLA':
    case 'DVSA':
      return <RecordIcon color={color} />;
    default:
      return <MailIcon color={color} />;
  }
}

const styles = StyleSheet.create({
  ring: { borderWidth: 1.5, borderStyle: 'dashed' },
});
