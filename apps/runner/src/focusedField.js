/** Functions that run inside the page or one of its frames. Each one is sent as text, so each must be complete alone. */

export const readOrigin = () => location.origin;
export const isLoaded = () => document.readyState === 'complete';

/** The label of the field that has the focus, for the member's steps. Null when no text goes into it. */
export function describeFocus() {
  let field = document.activeElement;
  while (field?.tagName === 'IFRAME' && field.contentDocument) field = field.contentDocument.activeElement;
  if (!field || !field.ownerDocument.hasFocus()) return null;
  const types = ['text', 'email', 'tel', 'password', 'number', 'search', 'url'];
  const isText = field.tagName === 'TEXTAREA' || (field.tagName === 'INPUT' && types.includes(field.type));
  if (!isText || field.disabled || field.readOnly) return null;
  return { label: (field.labels?.[0]?.innerText || field.getAttribute('aria-label') || field.placeholder || '').trim().slice(0, 80) };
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

/** Leaves nothing secret for the agent to read when it gets the page back. */
export function clearSecrets() {
  for (const input of document.querySelectorAll('input[type=password], input[autocomplete^="cc-"], input[autocomplete="one-time-code"]')) {
    input.value = '';
    input.removeAttribute('value');
  }
}
