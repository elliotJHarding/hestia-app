import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { hestiaColors } from '../../theme/hestia';
import { HEARTH_BAR_PATH } from './icons';

/*
 * The logo flame, burning while Hestia works. A 12-drawing loop drawn by hand in the way of
 * traditional effects animation, played on twos (83 ms a drawing at 24 fps), so one loop takes 1 s.
 * The tongue rises, swells and stretches; its top splits off as a piece that rises and shrinks;
 * a new side tongue is born at the shoulder (drawing 8) and climbs into the body (drawing 5).
 * Each new side tongue picks the left or right side at random when it is born, so the side never jumps,
 * and the loose piece (drawings 6 to 10) keeps the side it split from. The base and the bar never move.
 * Designed on the "Hestia chat loading animations" canvas, concept 4.
 */
const BODIES = [
  "M 16.8 12.8 C 16.8 9.6 13.4 8.6 12 5 C 11.7 7.4 10.8 7.4 10.4 9.6 C 9.5 9.1 8.8 9.2 8.4 7.6 C 7.9 9.6 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.8 7.6 12.4 4 C 12.1 6.4 11 7.2 10.6 9.4 C 9.7 8.9 8.9 8.4 8.5 6.8 C 8 8.8 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.5 6.6 12.1 3 C 11.8 5.4 11.2 6.8 10.8 9 C 9.9 8.5 9.1 7.6 8.7 6 C 8.2 8 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 14 5.8 12.6 2.2 C 12.3 4.6 11.4 6.2 11 8.4 C 10.1 7.9 9.4 7 9 5.4 C 8.5 7.4 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.6 5 12.2 1.4 C 11.9 3.8 11.5 5.4 11.1 7.6 C 10.2 7.1 9.8 6.8 9.4 5.2 C 8.9 7.2 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 14 4.4 12.6 0.8 C 12.3 3.2 11.6 4.8 11.2 7 C 10.3 6.5 10.3 7 9.9 5.4 C 9.4 7.4 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.7 7.2 12.3 3.6 C 11.7 6.6 7.2 9.4 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 14 7.8 12.6 4.2 C 12 7.2 7.2 9.4 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.6 8.4 12.2 4.8 C 11.9 7.2 9.8 8 9.4 10.2 C 8.5 9.7 8.4 10.6 8 9 C 7.5 11 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.9 8.8 12.5 5.2 C 12.2 7.6 10 8.1 9.6 10.3 C 8.7 9.8 8.4 10.3 8 8.7 C 7.5 10.7 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.5 9 12.1 5.4 C 11.8 7.8 10.4 7.8 10 10 C 9.1 9.5 8.5 9.8 8.1 8.2 C 7.6 10.2 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
  "M 16.8 12.8 C 16.8 9.6 13.8 9 12.4 5.4 C 12.1 7.8 10.6 7.6 10.2 9.8 C 9.3 9.3 8.7 9.4 8.3 7.8 C 7.8 9.8 7.2 10.8 7.2 12.8 A 4.8 4.8 0 0 0 16.8 12.8 Z",
];

const PIECES: (string | null)[] = [
  null,
  null,
  null,
  null,
  null,
  null,
  " M 12.5 1 C 12.8 1.8 13.4 2.5 13.2 3.1 C 13 3.6 12 3.6 11.8 3.1 C 11.6 2.5 12.2 1.8 12.5 1 Z",
  " M 12.67 0.18 C 12.91 0.82 13.39 1.38 13.23 1.86 C 13.07 2.26 12.26 2.26 12.1 1.86 C 11.94 1.38 12.43 0.82 12.67 0.18 Z",
  " M 12.82 -0.54 C 13 -0.06 13.36 0.36 13.24 0.72 C 13.12 1.02 12.51 1.02 12.4 0.72 C 12.27 0.36 12.64 -0.06 12.82 -0.54 Z",
  " M 12.97 -1.26 C 13.09 -0.94 13.33 -0.66 13.25 -0.42 C 13.17 -0.22 12.77 -0.22 12.69 -0.42 C 12.61 -0.66 12.85 -0.94 12.97 -1.26 Z",
  " M 13.06 -1.58 C 13.12 -1.42 13.24 -1.28 13.2 -1.16 C 13.16 -1.06 12.96 -1.06 12.92 -1.16 C 12.88 -1.28 13 -1.42 13.06 -1.58 Z",
  null,
];

const DRAWING_MS = 1000 / 12;
const BIRTH = 8;
const SPLIT = 6;
const MIRROR = 'matrix(-1 0 0 1 24 0)';

type Frame = { drawing: number; mirrored: boolean; pieceMirrored: boolean; sameSideRun: number };

function nextFrame(frame: Frame): Frame {
  const drawing = (frame.drawing + 1) % BODIES.length;
  let { mirrored, sameSideRun } = frame;
  if (drawing === BIRTH) {
    // A random side, but never the same side more than twice in a row.
    const flip = sameSideRun >= 2 || Math.random() < 0.5;
    mirrored = flip ? !mirrored : mirrored;
    sameSideRun = flip ? 1 : sameSideRun + 1;
  }
  const pieceMirrored = drawing === SPLIT ? mirrored : frame.pieceMirrored;
  return { drawing, mirrored, pieceMirrored, sameSideRun };
}

const FIRST: Frame = { drawing: 0, mirrored: false, pieceMirrored: false, sameSideRun: 1 };

/** The flame on the hearth bar, burning. Still when the member asks for reduced motion. */
export function FlameLoader({ size = 30 }: { size?: number }) {
  const [frame, setFrame] = useState(FIRST);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      setFrame(FIRST);
      return;
    }
    const timer = setInterval(() => setFrame(nextFrame), DRAWING_MS);
    return () => clearInterval(timer);
  }, [reduceMotion]);

  const piece = PIECES[frame.drawing];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ overflow: 'visible' }}>
      <Path d={BODIES[frame.drawing]} transform={frame.mirrored ? MIRROR : undefined} fill={hestiaColors.ember} />
      {piece && <Path d={piece} transform={frame.pieceMirrored ? MIRROR : undefined} fill={hestiaColors.ember} />}
      <Path d={HEARTH_BAR_PATH} stroke={hestiaColors.ink} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}
