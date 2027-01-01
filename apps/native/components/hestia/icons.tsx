import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { hestiaColors } from '../../theme/hestia';

type IconProps = { size?: number; color?: ColorValue };

const FLAME_PATH =
  'M12 2.5c.6 3 4.8 5.2 4.8 10.3a4.8 4.8 0 01-9.6 0c0-2.3 1.2-3.8 2.2-4.8.2 1.8 1 2.8 2 3.2-.5-3 .1-6.2.6-8.7z';

/** The hearth bar under the flame. The logo is always the flame on this bar, as in the app icon and FlameLoader. */
export const HEARTH_BAR_PATH = 'M5 21h14';

/**
 * The Hestia logo, the flame on the hearth bar. It also stands for the agent: the flame is
 * filled when the agent is working, and an outline when the agent is idle.
 */
export function FlameMark({
  size = 24,
  filled = true,
  color = hestiaColors.ember,
  barColor = hestiaColors.ink,
}: IconProps & { filled?: boolean; barColor?: ColorValue }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={FLAME_PATH}
        fill={filled ? color : 'none'}
        stroke={filled ? 'none' : color}
        strokeWidth={2}
      />
      <Path d={HEARTH_BAR_PATH} stroke={barColor} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}

/** The Home tab: the logo, with the bar in the tab's active or inactive colour. */
export function HomeTabIcon({ size = 24, color = hestiaColors.ink }: IconProps) {
  return <FlameMark size={size} barColor={color} />;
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

export function PhotoIcon({ size = 22, color = hestiaColors.inkSoft }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3.5} y={5} width={17} height={14} rx={2} stroke={color} {...line} />
      <Circle cx={8.5} cy={9.8} r={1.5} stroke={color} {...line} />
      <Path d="M4 17l5-4 3 2.2 4-3.7 4.2 3.7" stroke={color} {...line} />
    </Svg>
  );
}

export function CloseIcon({ size = 16, color = hestiaColors.surface }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 6l12 12M18 6L6 18" stroke={color} {...line} strokeWidth={2.4} />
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

export function MailIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3.5} y={5.5} width={17} height={13} rx={2} stroke={color} {...line} />
      <Path d="M4 7.5l8 6 8-6" stroke={color} {...line} />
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

export function HouseIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.5 11L12 4l8.5 7" stroke={color} {...line} />
      <Path d="M6 9.5V20h12V9.5M10 20v-5h4v5" stroke={color} {...line} />
    </Svg>
  );
}

/** A bill: a sheet with a torn foot and a pound sign. */
export function BillsIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" stroke={color} {...line} />
      <Path d="M13.8 8.5a2 2 0 00-3.3 1.5v4.5M9.5 12h3.5M9.5 14.5h5" stroke={color} {...line} />
    </Svg>
  );
}

export function PlusIcon({ size = 18, color = hestiaColors.surface }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 5v14M5 12h14" stroke={color} {...line} strokeWidth={2.2} />
    </Svg>
  );
}

export function ChevronIcon({ size = 16, color = hestiaColors.emberDeep }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9 6l6 6-6 6" stroke={color} {...line} strokeWidth={2} />
    </Svg>
  );
}

export function CheckIcon({ size = 16, color = hestiaColors.surface }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} {...line} strokeWidth={2.4} />
    </Svg>
  );
}

/** The icons an agent-made area can choose, by the names in the area contract (AreaIconName). */
type AreaIconPaths = { paths: string[]; circles?: [number, number, number][] };

const AREA_ICON_SHAPES: Record<string, AreaIconPaths> = {
  home: { paths: ['M4 11l8-6.5 8 6.5', 'M6 9.5V20h12V9.5', 'M10 20v-5h4v5'] },
  paw: {
    paths: ['M12 13c-3 0-5 2.8-5 4.6 0 1.4 1.2 2 2.4 2 1 0 1.6-.6 2.6-.6s1.6.6 2.6.6c1.2 0 2.4-.6 2.4-2 0-1.8-2-4.6-5-4.6z'],
    circles: [[6, 10.5, 1.6], [9.5, 6.5, 1.6], [14.5, 6.5, 1.6], [18, 10.5, 1.6]],
  },
  heart: { paths: ['M12 20s-7.5-4.6-7.5-10A4 4 0 0112 7.6 4 4 0 0119.5 10c0 5.4-7.5 10-7.5 10z'] },
  wrench: { paths: ['M14.5 4.5a4.5 4.5 0 00-4.3 5.9L4 16.6 7.4 20l6.2-6.2a4.5 4.5 0 005.9-4.3l-2.7 2.7-2.9-.6-.6-2.9z'] },
  leaf: { paths: ['M5 19c0-8 5-14 15-14 0 10-6 15-14 15', 'M5 19l7-7'] },
  star: { paths: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z'] },
  book: { paths: ['M5 4.5h10a2 2 0 012 2V20H7a2 2 0 01-2-2z', 'M5 18a2 2 0 012-2h10', 'M19 7v13'] },
  money: { paths: ['M3.5 7h17v10h-17z', 'M6.5 10v4M17.5 10v4'], circles: [[12, 12, 2.2]] },
  gift: { paths: ['M4 9h16v4H4z', 'M5.5 13v7h13v-7', 'M12 9v11', 'M12 9c-1-3-5-3.5-5-1.2C7 9 12 9 12 9zM12 9c1-3 5-3.5 5-1.2C17 9 12 9 12 9z'] },
  briefcase: { paths: ['M3.5 8h17v11h-17z', 'M9 8V5.5h6V8', 'M3.5 13h17'] },
  plane: { paths: ['M10.5 13.5L3.5 11l1.5-1.5 7 1L16 6.5a1.8 1.8 0 012.5 2.5L14.5 13l1 7L14 21.5l-2.5-7'] },
  box: { paths: ['M4 8l8-4 8 4v8l-8 4-8-4z', 'M4 8l8 4 8-4', 'M12 12v8'] },
};

/** The icon of an agent-made area. An icon name the app does not know shows as a box. */
export function AreaIcon({ name, size = 22, color = hestiaColors.ink }: IconProps & { name: string }) {
  const shape = AREA_ICON_SHAPES[name] ?? AREA_ICON_SHAPES.box;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {shape.paths.map((d) => (
        <Path key={d} d={d} stroke={color} {...line} />
      ))}
      {shape.circles?.map(([cx, cy, r]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} stroke={color} {...line} />
      ))}
    </Svg>
  );
}

/** A web browser. */
export function GlobeIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={8.5} stroke={color} {...line} />
      <Path d="M3.5 12h17M12 3.5c5 4.8 5 12.2 0 17M12 3.5c-5 4.8-5 12.2 0 17" stroke={color} {...line} />
    </Svg>
  );
}

export function QuestionIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={8.5} stroke={color} {...line} />
      <Path d="M9.6 9.8a2.5 2.5 0 014.9.6c0 1.7-2.5 2-2.5 3.6M12 16.8v.1" stroke={color} {...line} />
    </Svg>
  );
}

/** Something to come back to later. */
export function ClockIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={8.5} stroke={color} {...line} />
      <Path d="M12 7.2V12l3.2 2" stroke={color} {...line} />
    </Svg>
  );
}

export function BookmarkIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6.5 4h11v16L12 16l-5.5 4z" stroke={color} {...line} />
    </Svg>
  );
}

/** A new version of the app. */
export function DownloadIcon({ size = 22, color = hestiaColors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15" stroke={color} {...line} />
    </Svg>
  );
}

/** Only this member sees it. */
export function PrivateIcon({ size = 12, color = hestiaColors.muted }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 017 0v3" stroke={color} {...line} strokeWidth={2} />
    </Svg>
  );
}

/** Dictate a message. */
export function MicIcon({ size = 22, color = hestiaColors.inkSoft }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={9} y={3} width={6} height={11} rx={3} stroke={color} {...line} />
      <Path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3" stroke={color} {...line} />
    </Svg>
  );
    </Svg>
  );
}

export function HolidaysIcon({ size, color }: IconProps) {
  return <AreaIcon name="plane" size={size} color={color} />;
}
