import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState } from 'react-native';
import { listen, type Listening } from './speech';

/**
 * The microphone of a message box. It adds the spoken words after the text that is there already. It goes off when the
 * member finishes, stops to think for a while, or leaves the screen or the app.
 */
export function useDictation({ onText, onProblem }: {
  onText: (text: string) => void;
  onProblem: (problem: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const current = useRef<Listening | null>(null);

  const cancel = useCallback(() => {
    current.current?.cancel();
    current.current = null;
    setListening(false);
  }, []);

  const start = (textBefore: string) => {
    cancel();
    setListening(true);
    current.current = listen({
      onWords: (words) => onText([textBefore.trimEnd(), words].filter(Boolean).join(' ')),
      onEnd: (problem) => {
        current.current = null;
        setListening(false);
        if (problem) onProblem(problem);
      },
    });
  };

  useFocusEffect(useCallback(() => cancel, [cancel]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      // Android also puts the app in the background while it asks for permission to use the microphone.
      if (state === 'background' && current.current?.isOn()) cancel();
    });
    return () => subscription.remove();
  }, [cancel]);

  return { listening, start, finish: () => current.current?.finish(), cancel };
}
