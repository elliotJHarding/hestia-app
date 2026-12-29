/** Functions that run inside the page or one of its frames. Each one is sent as text, so each must be complete alone. */

export const readOrigin = () => location.origin;
export const isLoaded = () => document.readyState === 'complete';

/** What the member's keyboard must know about the field that has the focus, or null. */
export function describeFocus() {
  let field = document.activeElement;
  while (field?.tagName === 'IFRAME' && field.contentDocument) field = field.contentDocument.activeElement;
  if (!field || !field.ownerDocument.hasFocus()) return null;
  if (field.tagName === 'SELECT') {
    return { kind: 'choice', origin: location.origin, label: field.labels?.[0]?.innerText ?? '', options: [...field.options].map((option) => option.text) };
  }
  const types = ['text', 'email', 'tel', 'password', 'number', 'search', 'url'];
  const isText = field.tagName === 'TEXTAREA' || (field.tagName === 'INPUT' && types.includes(field.type));
  if (!isText || field.disabled || field.readOnly) return null;
  const label = field.labels?.[0]?.innerText || field.getAttribute('aria-label') || field.placeholder || '';
  const passwordInput = field.form?.querySelector('input[type=password]');
  const hasUsername = [...(field.form?.elements ?? [])].some((input) => ['text', 'email', 'tel'].includes(input.type));
  return {
    kind: passwordInput && hasUsername ? 'login' : 'text',
    origin: location.origin, label: label.trim().slice(0, 80), type: field.type, autocomplete: field.autocomplete ?? '',
    secret: field.type === 'password' || /^(cc-|one-time-code|current-password)/.test(field.autocomplete ?? ''),
  };
}

/** Fills the login form. The origin check and the fill are one step, so the page cannot change between them. */
export function fillLogin(origin, username, password) {
  if (location.origin !== origin) return;
  const usable = (input) => !input.disabled && !input.readOnly && input.type !== 'hidden';
  const inputs = [...document.querySelectorAll('input')].filter(usable);
  const passwordInput = inputs.find((input) => input.type === 'password');
  if (!passwordInput) return;
  const before = inputs.slice(0, inputs.indexOf(passwordInput)).filter((input) => input.form === passwordInput.form);
  const usernameInput = before.findLast((input) => ['text', 'email', 'tel'].includes(input.type));
  for (const [input, text] of [[usernameInput, username], [passwordInput, password]]) {
    if (!input) continue;
    // The page's own framework, such as React, sees only a change through the original setter.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
    for (const event of ['input', 'change']) input.dispatchEvent(new Event(event, { bubbles: true }));
  }
}

export function choose(index) {
  const field = document.activeElement;
  if (field?.tagName !== 'SELECT') return;
  field.selectedIndex = index;
  for (const event of ['input', 'change']) field.dispatchEvent(new Event(event, { bubbles: true }));
}

/** Leaves nothing secret for the agent to read when it gets the page back. */
export function clearSecrets() {
  for (const input of document.querySelectorAll('input[type=password], input[autocomplete^="cc-"], input[autocomplete="one-time-code"]')) {
    input.value = '';
    input.removeAttribute('value');
  }
}
