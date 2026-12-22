import type { Question } from '@meals_client/core';

/** What Hestia does now that the question has an answer. */
export function replyTo({ kind, answer, answers }: Question): string {
  if (kind === 'FOOD_RULES') return 'Saved. Every meal that I suggest will follow this.';
  return answers.find((quick) => quick.answer === answer)?.then ?? 'Thank you. I will work from your answer.';
}

const NOTHING_TO_AVOID = 'Nothing to avoid';

export interface FoodRules {
  picked: string[];
  /** The member's own words. */
  others: string;
}

/** The saved food rules, so that a change starts from them and loses none. */
export function foodRulesOf({ answer, answers }: Question): FoodRules {
  const rules = !answer || answer === NOTHING_TO_AVOID ? [] : answer.split(', ');
  const isQuick = (rule: string) => answers.some((quick) => quick.answer === rule);
  return { picked: rules.filter(isQuick), others: rules.filter((rule) => !isQuick(rule)).join(', ') };
}

export function foodAnswerOf({ picked, others }: FoodRules): string {
  return [...picked, others.trim()].filter(Boolean).join(', ') || NOTHING_TO_AVOID;
}

/** The answer and who gave it, because one member answers for the household. */
export function answeredBy({ answer, decidedBy }: Question): string {
  return `${decidedBy} answered: ${answer}`;
}
