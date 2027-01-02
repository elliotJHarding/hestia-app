import type { JobQuestion } from '@meals_client/core';
import { longDate } from '../hestia/dates';
import { numberOrNull } from '../hestia/Form';

/** What the member tapped, and what they typed. `own` is null while "Something else" is closed. */
export interface JobAnswer {
  picked: string[];
  own: string | null;
}

const isTyped = ({ kind }: JobQuestion) => kind === 'TIME' || kind === 'AMOUNT' || kind === 'TEXT';

/** Hestia's guess, which the member can change. */
export const firstAnswer = (question: JobQuestion): JobAnswer =>
  isTyped(question) ? { picked: [], own: guessToEdit(question) } : { picked: question.suggested, own: null };

const guessToEdit = ({ kind, suggested: [guess] }: JobQuestion) => (guess && kind === 'AMOUNT' ? `£${guess}` : guess ?? '');

/** One time, amount or date that the browser agent could read in two ways. An empty answer is fine: the member skips it. */
export function isUnreadable({ kind }: JobQuestion, { own }: JobAnswer): boolean {
  if (!own?.trim()) return false;
  if (kind === 'AMOUNT') return numberOrNull(own.replace('£', '')) === undefined;
  return kind === 'TIME' && !/^([01]?\d|2[0-3])[:.][0-5]\d$/.test(own.trim());
}

/** The answer as the browser agent reads it. Empty when the member skips the question. */
export function answerWords(question: JobQuestion, { picked, own }: JobAnswer): string {
  const words = [...picked.map((value) => (question.kind === 'DATE' ? `${longDate(value)} ${value.slice(0, 4)}` : value)), own?.trim()].filter(Boolean).join(', ');
  return words && question.kind === 'AMOUNT' ? `£${words.replace('£', '').trim()}` : words;
}

export const answerLine = (question: JobQuestion, answer: JobAnswer) =>
  `${question.text} ${answerWords(question, answer) || 'No answer from the member.'}`;
