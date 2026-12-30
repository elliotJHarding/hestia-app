/**
 * What the runner reads and does in the page when the member answers in the chat. Each function runs inside the page and
 * is sent as text, so each must be complete alone.
 */

/** What the page itself says about the button that the member would approve. */
export function readButton(label) {
  const plain = (text) => text.replace(/\s+/g, ' ').trim().toLowerCase();
  const isVisible = (element) => element.checkVisibility() && element.getBoundingClientRect().width > 0;
  const words = (button) => button.innerText || button.value || button.getAttribute('aria-label') || button.title || '';
  const buttons = [...document.querySelectorAll('button, input[type=submit], input[type=button], [role=button]')]
    .filter((button) => isVisible(button) && plain(words(button)) === plain(label));
  // The page's text leaves out what stands in its fields.
  const fields = [...document.querySelectorAll('input:not([type=password]):not([type=hidden]), select, textarea')].filter(isVisible)
    .map((field) => field.selectedOptions?.[0]?.text ?? field.value);
  const text = [document.body.innerText, ...fields].join('\n');
  const cardFields = document.querySelector('input[autocomplete^="cc-"]');
  const cardFrame = [...document.querySelectorAll('iframe')].some((frame) => isVisible(frame) && /pay|checkout|card|stripe|adyen|3ds|braintree/i.test(frame.src));
  const terms = document.body.innerText.split(/\n|(?<=[.!?])\s/).map((line) => line.trim())
    .filter((line) => /\b(by (click|press|tap|continu|submit|book|confirm)|you (agree|accept|consent)|i (agree|accept|confirm|consent))/i.test(line));
  return {
    origin: location.origin, buttons: buttons.length, text,
    takesMoney: Boolean(cardFields) || cardFrame || /\b(card )?ending (in |with )?[•*\d ]*\d{4}\b/i.test(text),
    declares: /\bi declare\b|\bdeclaration\b|\bcriminal offence\b/i.test(text),
    terms: [...new Set(terms)].join(' '),
  };
}

/** The middle of the one button with these words, in view. Null when something covers it. */
export function pointOfButton(label) {
  const plain = (text) => text.replace(/\s+/g, ' ').trim().toLowerCase();
  const words = (button) => button.innerText || button.value || button.getAttribute('aria-label') || button.title || '';
  const [button, ...others] = [...document.querySelectorAll('button, input[type=submit], input[type=button], [role=button]')]
    .filter((candidate) => candidate.checkVisibility() && plain(words(candidate)) === plain(label));
  if (!button || others.length || button.disabled) return null;
  button.scrollIntoView({ block: 'center', behavior: 'instant' });
  const { left, top, width, height } = button.getBoundingClientRect();
  const point = { x: left + width / 2, y: top + height / 2 };
  return button.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
}

/** Which part of a login the page asks for now: 'password', also with a username, or only 'username', or null. */
export function loginStep() {
  const usable = (field) => field.checkVisibility() && !field.disabled && !field.readOnly;
  const inputs = [...document.querySelectorAll('input')].filter(usable);
  const passwords = inputs.filter((input) => input.type === 'password');
  // Two passwords, or a new one, make an account.
  if (passwords.length) return passwords.length === 1 && passwords[0].autocomplete !== 'new-password' ? 'password' : null;
  if (inputs.some((input) => input.autocomplete.includes('username'))) return 'username';
  const isUsername = (input) => ['text', 'email', 'tel'].includes(input.type)
    && /user|email|e-mail|login|account|customer|phone/i.test(`${input.name} ${input.id} ${input.labels?.[0]?.innerText ?? ''} ${input.placeholder}`);
  // An order or a contact form asks for an email address too, but among other fields, and its button says something else.
  const isOnlySignIn = ({ form }) => {
    const fields = [...form?.querySelectorAll('input, select, textarea') ?? []].filter(usable);
    const others = fields.filter((field) => !['checkbox', 'submit', 'button'].includes(field.type));
    const buttons = [...form?.querySelectorAll('button, input[type=submit]') ?? []].filter(usable);
    return others.length === 1 && buttons.some((button) => /^\s*(sign ?in|log ?in|continue|next)\b/i.test(button.innerText || button.value));
  };
  return inputs.some((input) => isUsername(input) && isOnlySignIn(input)) ? 'username' : null;
}

/** Tells the page that the login went from apart from the page that the site answers with. */
export const markPage = () => { window.hestiaSentLogin = true; };
export const isMarked = () => window.hestiaSentLogin === true;

/** For a site that asks for the username on a page of its own. */
export function fillUsername(origin, username) {
  if (location.origin !== origin) return false;
  const usable = (input) => input.checkVisibility() && !input.disabled && !input.readOnly;
  const inputs = [...document.querySelectorAll('input')].filter(usable);
  const field = inputs.find((input) => input.autocomplete.includes('username'))
    ?? inputs.find((input) => ['text', 'email', 'tel'].includes(input.type) && /user|email|e-mail|login|account|customer|phone/i.test(`${input.name} ${input.id} ${input.labels?.[0]?.innerText ?? ''} ${input.placeholder}`));
  if (!field) return false;
  field.focus();
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, username);
  for (const event of ['input', 'change']) field.dispatchEvent(new Event(event, { bubbles: true }));
  return true;
}

/** Puts the focus in the field for a code that the site sent, and empties it. False when the page has none. */
export function focusCodeField() {
  const inputs = [...document.querySelectorAll('input')].filter((input) => input.checkVisibility() && !input.disabled && !input.readOnly);
  const named = (input) => `${input.name} ${input.id} ${input.labels?.[0]?.innerText ?? ''} ${input.getAttribute('aria-label') ?? ''} ${input.placeholder}`;
  const field = inputs.find((input) => input.autocomplete === 'one-time-code')
    ?? inputs.find((input) => ['text', 'tel', 'number', 'password'].includes(input.type) && /\b(code|otp|passcode|pin|digit)/i.test(named(input)) && !/post ?code/i.test(named(input)));
  if (!field) return false;
  field.focus();
  field.select();
  return true;
}

/** The middle of the button that sends the form with the focus. Null when there is none to see: Enter can send it. */
export function pointOfSubmit() {
  const field = document.activeElement?.tagName === 'INPUT' ? document.activeElement : document.querySelector('input[type=password]');
  const form = field?.form ?? document;
  const isVisible = (button) => button.checkVisibility() && !button.disabled;
  const buttons = [...form.querySelectorAll('button, input[type=submit], [role=button]')].filter(isVisible);
  const words = (button) => button.innerText || button.value || button.getAttribute('aria-label') || '';
  const button = buttons.find((candidate) => /^\s*(sign ?in|log ?in|continue|next|verify|submit|confirm)\b/i.test(words(candidate)) && !/with|using/i.test(words(candidate)))
    ?? (field?.form && buttons.find((candidate) => candidate.type === 'submit'));
  if (!button) return null;
  button.scrollIntoView({ block: 'center', behavior: 'instant' });
  const { left, top, width, height } = button.getBoundingClientRect();
  const point = { x: left + width / 2, y: top + height / 2 };
  return button.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
}

export const focusPassword = () => document.querySelector('input[type=password]')?.focus();
