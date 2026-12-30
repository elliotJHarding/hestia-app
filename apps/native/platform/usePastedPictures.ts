import type { OutgoingPicture } from '@meals_client/core';

/** Only a browser pastes a picture into the message box. */
export function usePastedPictures(_onPaste: (pick: () => OutgoingPicture[]) => void): void {}
