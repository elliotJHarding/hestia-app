import { useEffect, useRef } from 'react';
import { useIsFocused } from 'expo-router';
import type { OutgoingPicture } from '@meals_client/core';
import { outgoingPicture } from './pictures';

/** A picture that the member pastes on the screen, for example a screenshot. Pasted words go to the box as always. */
export function usePastedPictures(onPaste: (pick: () => OutgoingPicture[]) => void): void {
  // The tabs keep a screen that is not shown, and it must not take the paste.
  const isFocused = useIsFocused();
  const latest = useRef(onPaste);
  latest.current = onPaste;

  useEffect(() => {
    if (!isFocused) return;
    const paste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])].filter(({ type }) => type.startsWith('image/'));
      if (!files.length) return;
      event.preventDefault();
      latest.current(() => files.map((file) => outgoingPicture({
        uri: URL.createObjectURL(file), name: file.name, mimeType: file.type, size: file.size, file,
      })));
    };
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, [isFocused]);
}
