import type { Listening, SpeechHandlers } from './speech';

const LANGUAGE = 'en-GB';
/** How long the member can stop to think before the browser stops listening. */
const QUIET_MS = 3000;

/** The part of the browser's speech recognition that Hestia uses. TypeScript has no types for it. */
type Recogniser = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecogniserClass = new () => Recogniser;

const { SpeechRecognition, webkitSpeechRecognition } = globalThis as {
  SpeechRecognition?: RecogniserClass;
  webkitSpeechRecognition?: RecogniserClass;
};
const BrowserRecogniser = SpeechRecognition ?? webkitSpeechRecognition;

export const canListen = Boolean(BrowserRecogniser);

/** Listens with the browser's own speech recognition, in British English. The browser asks for the microphone. */
export function listen({ onWords, onEnd }: SpeechHandlers): Listening {
  if (!BrowserRecogniser) throw new Error('This browser cannot listen');
  const recogniser = new BrowserRecogniser();
  recogniser.lang = LANGUAGE;
  recogniser.interimResults = true;
  recogniser.continuous = true;

  let heard = false;
  let problem: string | undefined;
  let quiet: ReturnType<typeof setTimeout> | undefined;

  recogniser.onresult = ({ results }) => {
    const words = [...results].map(([best]) => best.transcript.trim()).filter(Boolean).join(' ');
    if (!words) return;
    heard = true;
    clearTimeout(quiet);
    quiet = setTimeout(() => recogniser.stop(), QUIET_MS);
    onWords(words);
  };
  recogniser.onerror = ({ error }) => {
    if (error === 'aborted' || heard) return;
    if (error !== 'no-speech') console.warn('Could not listen', error);
    problem = problemFor(error);
  };
  recogniser.onend = () => {
    clearTimeout(quiet);
    onEnd(problem);
  };
  recogniser.start();

  return {
    isOn: () => true,
    finish: () => recogniser.stop(),
    cancel: () => {
      clearTimeout(quiet);
      recogniser.onresult = null;
      recogniser.onerror = null;
      recogniser.onend = null;
      recogniser.abort();
    },
  };
}

function problemFor(error: string): string {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'To speak to Hestia, allow the microphone in your browser.';
    case 'no-speech':
      return 'Didn’t catch that. Please try again.';
    default:
      return 'Dictation isn’t working in this browser. You can type instead.';
  }
}
