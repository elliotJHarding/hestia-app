/**
 * The Hestia look, from the approved mockups ("Hestia app mockups" canvas):
 * a tool first, with small hearth nods. The flame mark shows the agent's state;
 * ember marks a suggestion that waits for approval and the main action on a screen.
 *
 * This is the app's only theme: every screen, the Meals area included, styles from it.
 */
export const hestiaColors = {
  paper: '#f6f3ee',
  surface: '#ffffff',
  ink: '#1f1b17',
  inkSoft: '#3d3732',
  muted: '#6a625a',
  rule: '#e6dfd6',
  ruleSoft: '#efe9e1',
  field: '#d6ccbf',
  chip: '#ebe5dc',
  dashed: '#b8ad9f',
  ember: '#c2410c',
  emberDeep: '#9a3412',
  emberInk: '#7c2d12',
  emberWash: '#fbe8dc',
  emberRule: '#e2b79c',
  /** A connection or state that is good, for example "Connected". */
  ok: '#3f6b3a',
} as const;

/** Figtree weights, by the names that app/_layout.tsx registers. */
export const hestiaFonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semiBold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  /** The wordmark only. */
  wordmark: 'Marcellus_400Regular',
} as const;

/** Step values for gaps and padding (4 px base). */
export const hestiaSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const hestia = {
  colors: hestiaColors,
  fonts: hestiaFonts,
  spacing: hestiaSpacing,
  radius: { card: 12, field: 10, control: 8, pill: 22 },
  gutter: 20,
  /** The widest a content column grows, on a tablet or a wide browser window. */
  contentMaxWidth: 640,
} as const;
