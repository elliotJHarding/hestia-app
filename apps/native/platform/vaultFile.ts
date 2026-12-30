import { File, Paths } from 'expo-file-system';

/** The one file with what the phone keeps for the member's websites. It is locked: see siteVault.ts. */
const file = () => new File(Paths.document, 'hestia-sites.bin');

export async function readVault(): Promise<Uint8Array | null> {
  return file().exists ? file().bytes() : null;
}

export async function writeVault(locked: Uint8Array): Promise<void> {
  if (!file().exists) file().create();
  file().write(locked);
}

export async function deleteVault(): Promise<void> {
  if (file().exists) file().delete();
}
