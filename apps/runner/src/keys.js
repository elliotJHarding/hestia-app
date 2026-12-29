/** The runner's own keys and the pairing secret. They stay on this computer. Without them, each phone must pair again. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import nacl from 'tweetnacl';
import { fromBase64, pairingLink, toBase64 } from '@meals_client/live/protocol';

export function loadKeys(path) {
  if (!existsSync(path)) {
    const stored = {
      box: toBase64(nacl.box.keyPair().secretKey),
      signSeed: toBase64(nacl.randomBytes(nacl.sign.seedLength)),
      secret: toBase64(nacl.randomBytes(32)),
    };
    writeFileSync(path, JSON.stringify(stored), { mode: 0o600, flag: 'wx' });
  }
  const { box, signSeed, secret } = JSON.parse(readFileSync(path, 'utf8'));
  const boxKeys = nacl.box.keyPair.fromSecretKey(fromBase64(box));
  const signKeys = nacl.sign.keyPair.fromSeed(fromBase64(signSeed));
  const pairing = { boxKey: toBase64(boxKeys.publicKey), signKey: toBase64(signKeys.publicKey), secret };
  return { boxSecretKey: boxKeys.secretKey, signSecretKey: signKeys.secretKey, secret, pairing, pairingLink: pairingLink(pairing) };
}
