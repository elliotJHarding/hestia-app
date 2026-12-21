import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import type { TodoKind } from '@meals_client/core';
import { hestiaColors } from '../../theme/hestia';

const line = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const SHAPES: Record<TodoKind, { card?: boolean; paths: string[] }> = {
  // A bank card with a cross: a payment that failed or is due.
  PAYMENT: { card: true, paths: ['M3 10h18M7 15h3', 'M16 14l3 3M19 14l-3 3'] },
  // Two arrows in a circle: a policy that renews.
  RENEWAL: { paths: ['M19.5 10A8 8 0 005.6 6.6M4.5 14a8 8 0 0013.9 3.4', 'M5 3v4h4M19 21v-4h-4'] },
  // A clipboard with a tick: a test.
  MOT: { paths: ['M9 4h6v3H9z', 'M7 5.5H5.5v15h13v-15H17', 'M9 13.5l2 2 4-4'] },
  // A tax disc.
  ROAD_TAX: { paths: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z', 'M8 12h8M8 9h8M8 15h5'] },
  // A drop of oil: a service.
  SERVICE: { paths: ['M12 3.5c3 4.3 6 7.3 6 10.5a6 6 0 01-12 0c0-3.2 3-6.2 6-10.5z'] },
  REPAIR: { paths: ['M14.5 5.5a4 4 0 00-5 5L4 16v4h4l5.5-5.5a4 4 0 005-5l-2.5 2.5-3-3z'] },
  // A ticket with a torn edge: a fine.
  FINE: { paths: ['M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z', 'M9 8h6M9 12h6'] },
  // A road: a charge to drive somewhere.
  ROAD_CHARGE: { paths: ['M8 3L5 21M16 3l3 18', 'M12 4v3M12 10.5v3M12 17v3'] },
  RECALL: { paths: ['M12 3l9.5 17h-19z', 'M12 10v4M12 17v.5'] },
  // A shop tag: a warranty that ends.
  WARRANTY: { paths: ['M3.5 12.5V4h8.5l8.5 8.5-8.5 8.5z', 'M8 8.5v.01'] },
  // A dial with a needle: a meter to read.
  METER_READING: { paths: ['M4.5 16a7.5 7.5 0 1115 0', 'M12 16l3.5-4.5', 'M3.5 19.5h17'] },
  OTHER: { paths: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z', 'M8 12.5l2.5 2.5 5.5-5.5'] },
};

/** The icon of a todo's kind: in a small square in a list, or bare on a line of a card. */
export function TodoIcon({ kind, bare, size = 17, color = hestiaColors.ember }: { kind: TodoKind; bare?: boolean; size?: number; color?: string }) {
  const shape = SHAPES[kind] ?? SHAPES.OTHER;
  return (
    <View style={bare ? undefined : styles.frame}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {shape.card ? <Rect x={3} y={6} width={18} height={12} rx={2} stroke={color} {...line} /> : null}
        {shape.paths.map((d) => (
          <Path key={d} d={d} stroke={color} {...line} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hestiaColors.surface,
    borderWidth: 1,
    borderColor: hestiaColors.rule,
  },
});
