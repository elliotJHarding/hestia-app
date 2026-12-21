import type { PolicyKind } from '@meals_client/core';
import { hestia } from '../../theme/hestia';
import { CoverIcon, PersonIcon } from '../cars/icons';
import { AreaIcon, CarsIcon } from '../hestia/icons';

const AREA_ICONS: Partial<Record<PolicyKind, string>> = {
  HOME: 'home',
  CONTENTS: 'home',
  HOME_EMERGENCY: 'wrench',
  TRAVEL: 'plane',
  PET: 'paw',
  HEALTH: 'heart',
};

/** What a policy protects, for a row whose insurer has no logo. */
export function PolicyIcon({ kind, size = 20 }: { kind: PolicyKind; size?: number }) {
  const props = { size, color: hestia.colors.stone };
  if (kind === 'CAR' || kind === 'BREAKDOWN') return <CarsIcon {...props} />;
  if (kind === 'LIFE') return <PersonIcon {...props} />;
  const icon = AREA_ICONS[kind];
  return icon ? <AreaIcon name={icon} {...props} /> : <CoverIcon {...props} />;
}
