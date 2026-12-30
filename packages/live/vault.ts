/** Locks what the phone keeps for the member in a file. The phone's secure storage holds only the key. */
import nacl from 'tweetnacl';

export const newVaultKey = (): Uint8Array => nacl.randomBytes(nacl.secretbox.keyLength);

export function lock(text: string, key: Uint8Array): Uint8Array {
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const box = nacl.secretbox(Uint8Array.from(new TextEncoder().encode(text)), nonce, key);
  const locked = new Uint8Array(nonce.length + box.length);
  locked.set(nonce);
  locked.set(box, nonce.length);
  return locked;
}

/** Null when the key is wrong or somebody changed the file. */
export function unlock(locked: Uint8Array, key: Uint8Array): string | null {
  const { nonceLength } = nacl.secretbox;
  if (locked.length <= nonceLength) return null;
  const opened = nacl.secretbox.open(locked.subarray(nonceLength), locked.subarray(0, nonceLength), key);
  return opened && new TextDecoder().decode(opened);
}
