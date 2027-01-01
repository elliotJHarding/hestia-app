import { Platform } from 'react-native';
import { ExpoSpeechRecognitionModule as recogniser } from 'expo-speech-recognition';

const LANGUAGE = 'en-GB';
/** How long the member can stop to think before the phone stops listening. */
const QUIET_MS = 3000;

export type SpeechHandlers = {
  /** All the words heard since the start, each time there are more or better ones. */
  onWords: (words: string) => void;
  /** The microphone is off: the member finished, or there is a problem, in words for the member. */
  onEnd: (problem?: string) => void;
};

export type Listening = {
  /** False while the phone still asks the member for permission. */
  isOn: () => boolean;
  /** Stops the microphone. The last words still arrive. */
  finish: () => void;
  /** Stops the microphone, and nothing more arrives. */
  cancel: () => void;
};

export const canListen = recogniser.isRecognitionAvailable();

/** Listens with the phone's own speech recognition, in British English. It asks for the microphone the first time. */
export function listen({ onWords, onEnd }: SpeechHandlers): Listening {
  let over = false;
  let started = false;
  let heard = false;
  let lacksLanguage = false;
  let problem: string | undefined;

  const stopFollowing = () => {
    over = true;
    subscriptions.forEach((subscription) => subscription.remove());
  };
  const end = () => {
    if (over) return;
    stopFollowing();
    onEnd(problem);
    if (lacksLanguage) offerLanguage();
  };

  const subscriptions = [
    recogniser.addListener('audiostart', () => {
      started = true;
    }),
    recogniser.addListener('result', ({ results }) => {
      const words = results[0]?.transcript;
      if (!words) return;
      heard = true;
      onWords(words);
    }),
    recogniser.addListener('error', ({ error, message }) => {
      if (error === 'aborted' || heard) return;
      if (error !== 'no-speech' && error !== 'speech-timeout') console.warn('Could not listen', error, message);
      problem = problemFor(error);
    }),
    recogniser.addListener('end', () => {
      // An earlier, cancelled listening can end after this one began.
      if (started || problem) end();
    }),
  ];

  const start = async () => {
    const { granted } = await recogniser.requestPermissionsAsync();
    if (over) return;
    if (!granted) {
      problem = problemFor('not-allowed');
      end();
      return;
    }
    const onDevice = await onDeviceSpeech();
    if (over) return;
    lacksLanguage = onDevice === 'no language yet';
    recogniser.start({
      lang: LANGUAGE,
      interimResults: true,
      addsPunctuation: true,
      requiresOnDeviceRecognition: onDevice === 'ready',
      androidIntentOptions: { EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: QUIET_MS },
    });
  };
  start().catch((error) => {
    console.warn('Could not start to listen', error);
    problem = problemFor('unknown');
    end();
  });

  return {
    isOn: () => started,
    finish: () => (started ? recogniser.stop() : end()),
    cancel: () => {
      if (over) return;
      stopFollowing();
      recogniser.abort();
    },
  };
}

/** "ready": the phone turns British English into words by itself, so no speech leaves it. If not, its speech service does. */
async function onDeviceSpeech(): Promise<'ready' | 'no language yet' | 'none'> {
  if (!recogniser.supportsOnDeviceRecognition()) return 'none';
  const { locales, installedLocales } = await recogniser.getSupportedLocales({});
  if (installedLocales.includes(LANGUAGE)) return 'ready';
  return locales.includes(LANGUAGE) ? 'no language yet' : 'none';
}

let languageOffered = false;

/** Android asks the member whether to download British English. Then the next dictation stays on the phone. */
function offerLanguage() {
  if (Platform.OS !== 'android' || languageOffered) return;
  languageOffered = true;
  recogniser.androidTriggerOfflineModelDownload({ locale: LANGUAGE })
    .catch((error) => console.warn('Could not get British English for this phone', error));
}

function problemFor(error: string): string {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'To speak to Hestia, allow the microphone in your phone’s settings.';
    case 'no-speech':
    case 'speech-timeout':
      return 'Didn’t catch that. Please try again.';
    default:
      return 'Dictation isn’t working right now. You can type instead.';
  }
}
