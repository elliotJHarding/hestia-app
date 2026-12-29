/**
 * The questions that a member answers in the chat, without the page: a login, a code, or one press of a final button.
 * The runner itself enters the answer. The agent gets no login, no code, and no right to press.
 */
import { setTimeout as sleep } from 'node:timers/promises';
import { fillLogin, isLoaded, readOrigin } from './focusedField.js';
import { fillUsername, focusCodeField, focusPassword, loginStep, pointOfButton, pointOfSubmit, readButton } from './pageAsks.js';
import { isForMemberOnly } from './pressGuard.js';
import { answered, ASKED_FOR_CODE, ASKED_FOR_LOGIN, askedToPress, ENTERED_CODE, ENTERED_LOGIN } from './steps.js';

const MOST_FACTS = 4;
const LONGEST_FACT = 80;
const LONGEST_TERMS = 400;
const SITE_ANSWERS_MS = 12_000;

const AMOUNT = /[£€$]\s?\d/;
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const DATE = new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b|\\b${MONTH}\\s+\\d{1,2}\\b|\\b\\d{1,2}/\\d{1,2}/\\d{2,4}\\b`, 'i');

const plain = (text) => String(text).replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Each kind: `prepare` looks at the page, and gives what the member must see, or { refuse } with an outcome for the agent.
 * `answer` is the message of the member's phone that ends the turn, and `enter` does it and gives the outcome.
 */
export const ASKS = {
  sign_in: {
    asked: () => ASKED_FOR_LOGIN,
    ended: { signed_in: ENTERED_LOGIN },
    prepare: async ({ page }) => ((await page.run(loginStep)) ? {} : { refuse: 'no_login' }),
    answer: 'sign_in',
    enter: async ({ page, turn, hide }, { username, password }) => {
      hide(password);
      if ((await page.run(loginStep)) === 'username') {
        if (!(await page.run(fillUsername, turn.origin, username))) return 'changed';
        await sendForm(page);
        await until(async () => (await page.run(loginStep)) === 'password');
      }
      if ((await page.run(readOrigin)) !== turn.origin) return 'other_site';
      await page.run(focusPassword);
      await page.run(fillLogin, turn.origin, username, password);
      await sendForm(page);
      await until(async () => (await page.run(loginStep)) !== 'password');
      return 'signed_in';
    },
  },
  code: {
    asked: () => ASKED_FOR_CODE,
    ended: { entered_code: ENTERED_CODE },
    prepare: async ({ page }) => {
      const { text, takesMoney } = await page.run(readButton, '');
      // A code from a bank pays.
      if (takesMoney || AMOUNT.test(text) || /\b(bank|payment)\b/i.test(text)) return { refuse: 'takes_money' };
      return (await page.run(focusCodeField)) ? {} : { refuse: 'no_code_field' };
    },
    answer: 'code',
    enter: async ({ page, turn, hide }, { value }) => {
      if ((await page.run(readOrigin)) !== turn.origin || !(await page.run(focusCodeField))) return 'changed';
      hide(value);
      // Some sites have a field for each digit, and go to the next one after each key.
      for (const text of value.trim()) {
        await page.send('Input.dispatchKeyEvent', { type: 'keyDown', text, key: text });
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: text });
      }
      if (await page.run(focusCodeField)) await sendForm(page);
      await until(async () => !(await page.run(focusCodeField)));
      return 'entered_code';
    },
  },
  approve: {
    asked: ({ button }) => askedToPress(button),
    ended: { pressed: ({ button }) => answered(button) },
    prepare: async ({ page, ask }) => {
      const button = String(ask.button ?? '').trim().slice(0, LONGEST_FACT);
      const facts = (Array.isArray(ask.facts) ? ask.facts : []).slice(0, MOST_FACTS)
        .map(({ label, value }) => ({ label: String(label ?? '').slice(0, 30), value: String(value ?? '').trim().slice(0, LONGEST_FACT) }));
      const read = await page.run(readButton, button);
      const refuse = whyNotToPress(button, facts, read);
      return refuse ? { refuse } : { button, facts, terms: read.terms.slice(0, LONGEST_TERMS) };
    },
    answer: 'approve',
    enter: async ({ page, turn }) => {
      const read = await page.run(readButton, turn.button);
      const isSame = read.origin === turn.origin && read.terms.slice(0, LONGEST_TERMS) === turn.terms && !whyNotToPress(turn.button, turn.facts, read);
      const point = isSame ? await page.run(pointOfButton, turn.button) : null;
      if (!point) return 'changed';
      await click(page, point);
      // The agent could open another page at once, and the site would then never get the press.
      await until(async () => (await page.run(readButton, turn.button)).buttons === 0 && (await page.run(isLoaded)));
      return 'pressed';
    },
  },
};

/** The member decides from these facts, so each must stand on the page, and the price and the date must be among them. */
function whyNotToPress(button, facts, { buttons, text, takesMoney, declares }) {
  if (takesMoney || declares || isForMemberOnly(button)) return 'takes_money';
  if (!button || buttons !== 1) return 'no_button';
  const page = plain(text);
  if (facts.some(({ value }) => !value || !page.includes(plain(value)))) return 'not_on_page';
  const hasFact = (pattern) => facts.some(({ value }) => pattern.test(value));
  return [AMOUNT, DATE].every((pattern) => !pattern.test(text) || hasFact(pattern)) ? null : 'fact_missing';
}

async function sendForm(page) {
  const point = await page.run(pointOfSubmit);
  if (point) return click(page, point);
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
}

export async function click(page, { x, y }) {
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

/** A page that changes cannot answer, so an error only means "not yet". */
async function until(isTrue) {
  for (const end = Date.now() + SITE_ANSWERS_MS; Date.now() < end; await sleep(200)) {
    if (await isTrue().catch(() => false)) return;
  }
}
