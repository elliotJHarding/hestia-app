/**
 * The Hestia look, from the approved mockups ("Hestia app mockups" canvas):
 * a tool first, with small hearth nods. The flame mark shows the agent's state;
 * ember marks a suggestion that waits for approval.
 *
 * The Meals area screens still use the Grub theme (./index) until they are restyled.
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

export const hestia = {
  colors: hestiaColors,
  fonts: hestiaFonts,
  radius: { card: 12, field: 10, pill: 22 },
  gutter: 20,
} as const;
