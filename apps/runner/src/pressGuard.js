/**
 * Finds the presses that only a member may make, such as "Pay" or "Confirm booking".
 * It reads the words on the button, so a site with unusual words can pass. The agent's own rules are the second guard.
 */
const FINAL_WORDS = /\b(pay|buy|book|confirm|order|purchase|place|reserve|subscribe|submit|agree|complete|donate|register|sign up|send)\b/i;
/** The member does these on the page itself: they cost money, or accept something in the member's name. */
const MEMBER_ONLY_WORDS = /\b(pay|buy|order|purchase|subscribe|donate|checkout|agree|accept|declare|register|sign up|create)\b/i;
const SIGN_IN_WORDS = /\b(sign|log) ?in\b|\b(continue|sign|log) (in )?with\b/i;
const PAYMENT_FRAME = /pay|checkout|card|stripe|adyen|3ds|braintree/i;

export const isFinal = ({ label, frame }) => FINAL_WORDS.test(label ?? '') || PAYMENT_FRAME.test(frame ?? '');

/** A press that sends a login or asks for one. A link to a sign-in page only opens it. */
export const isSignIn = ({ label, asksPassword }) => Boolean(asksPassword) || SIGN_IN_WORDS.test(label ?? '');

export const isForMemberOnly = (label) => MEMBER_ONLY_WORDS.test(label);

/** True for the messages of the agent's client that press something. */
export function isPress({ method, params }) {
  if (method === 'Input.dispatchMouseEvent') return params.type === 'mousePressed';
  if (method === 'Input.dispatchTouchEvent') return params.type === 'touchStart';
  return method === 'Input.dispatchKeyEvent' && params.type !== 'keyUp' && ['Enter', ' ', 'Space'].includes(params.key);
}

/** Where the press is, or null for a key, which goes to the field with the focus. */
export function pressedPoint({ params }) {
  const { x, y } = params.touchPoints?.[0] ?? params;
  return x === undefined ? null : { x, y };
}

/** Runs in the page: what a press at this place, or on the field with the focus, does. Must be complete alone. */
export function describePress(point) {
  let element = document.activeElement;
  if (point) {
    let { x, y } = point;
    let root = document;
    // Goes into shadow roots, and into frames of the same site.
    for (;;) {
      const found = root.elementFromPoint(x, y);
      if (!found || found === element) break;
      element = found;
      if (found.shadowRoot) root = found.shadowRoot;
      else if (found.tagName === 'IFRAME' && found.contentDocument) {
        const box = found.getBoundingClientRect();
        [x, y, root] = [x - box.left - found.clientLeft, y - box.top - found.clientTop, found.contentDocument];
      } else break;
    }
  }
  while (!point && element) {
    const inner = element.shadowRoot?.activeElement ?? element.contentDocument?.activeElement;
    if (!inner) break;
    element = inner;
  }
  if (!element) return {};
  if (element.tagName === 'IFRAME') return { frame: element.src };
  const words = (button) => (button?.innerText || button?.value || button?.getAttribute('aria-label') || button?.title || '').trim().slice(0, 80);
  const button = element.closest('button, input[type=submit], input[type=button], input[type=image], [role=button], label, a');
  // A plain link only opens a page.
  if (button?.tagName === 'A' && button.getAttribute('role') !== 'button' && /^https?:/.test(button.href) && !button.getAttribute('href').startsWith('#')) return {};
  const asksPassword = [...(button?.form ?? element.form)?.querySelectorAll('input[type=password]') ?? []].some((field) => field.checkVisibility());
  if (button) return { label: words(button), asksPassword };
  // Enter in a field sends its form.
  if (!point && element.form) return { asksPassword, label: words(element.form.querySelector('button[type=submit], input[type=submit], button:not([type])')) };
  return {};
}

const REFUSAL_ID = 'hestia-refusal';

/** Runs in the page: tells the agent, which reads the page after each press. It covers nothing that can be pressed. */
export const showRefusal = `(label, next) => {
  const note = document.getElementById('${REFUSAL_ID}') ?? document.body.appendChild(document.createElement('div'));
  note.id = '${REFUSAL_ID}';
  note.setAttribute('role', 'alert');
  note.textContent = 'Hestia did not press "' + label + '". ' + next;
  note.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:8px;background:#fff;color:#000;pointer-events:none;z-index:2147483647';
}`;

/** Runs in the page, before the member sees it. */
export const hideRefusal = `() => document.getElementById('${REFUSAL_ID}')?.remove()`;
