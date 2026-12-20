import { useWindowDimensions } from 'react-native';
import { hestia } from '../../theme/hestia';

/** True on a window wide enough for the side navigation: a tablet in landscape or a desktop browser. */
export function useIsWide(): boolean {
  return useWindowDimensions().width >= hestia.wideMinWidth;
}
