import * as DocumentPicker from 'expo-document-picker';
import type { OutgoingPicture } from '@meals_client/core';

/** The server's limits (ChatController and application.properties in hestia-server). */
export const MAX_PICTURES = 4;
const MAX_PICTURE_BYTES = 12 * 1024 * 1024;
const READABLE = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Why Hestia cannot take a picture, in words for the member. */
export class PictureProblem extends Error {}

type PickedFile = { uri: string; name: string; mimeType?: string; size?: number; file?: Blob };

export function outgoingPicture({ uri, name, mimeType = '', size = 0, file }: PickedFile): OutgoingPicture {
  if (!READABLE.includes(mimeType)) {
    throw new PictureProblem('Hestia can’t open that type of picture. Try a JPEG or a PNG.');
  }
  if (size > MAX_PICTURE_BYTES) {
    throw new PictureProblem('That picture is too large. Try one under 12 MB.');
  }
  return { uri, name, mimeType, file };
}

/** The pictures that the member chose. Empty when they changed their mind. */
export async function choosePictures(): Promise<OutgoingPicture[]> {
  const chosen = await DocumentPicker.getDocumentAsync({ type: 'image/*', multiple: true, copyToCacheDirectory: true });
  return chosen.canceled ? [] : chosen.assets.map(outgoingPicture);
}
