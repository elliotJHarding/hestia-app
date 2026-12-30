/** Moves a page from the runner's browser to the member's phone, so that they use the real page. */
import type { Cookie } from './sites';

/** What Hestia filled in. The page has other fields of the same type and name, so it says which one of them. */
export interface FilledField {
  type: string;
  name: string;
  id: string;
  place: number;
  value: string;
  checked: boolean;
}

export interface PageState {
  url: string;
  fields: FilledField[];
  cookies: Cookie[];
  local: [string, string][];
  session: [string, string][];
}

/** The handover page has this mark, and the real page does not. */
export const HANDOVER_ID = 'hestia-handover';

/**
 * A page for the site's own address. It puts the site's storage back, and then opens the real page. The app itself sets
 * the cookies, because a page cannot set one that is HttpOnly.
 */
export function handoverHtml({ url, local, session }: PageState): string {
  // A "<" in the data could end the script.
  const data = JSON.stringify({ url, local, session }).replace(/</g, '\\u003c');
  return `<!doctype html><script id="${HANDOVER_ID}">(${putBack})(${data})</script>`;
}

/** Fills in the real page as it was. A page opens with empty fields, and some draw their fields late. */
export const refillScript = ({ fields }: PageState): string => `(${refill})(${JSON.stringify(fields)}); true;`;

const REFILL_EVERY_MS = 250;
const REFILL_TRIES = 20;

const refill = `function (fields) {
  function put(given) {
    var field = Array.from(document.querySelectorAll('input, select, textarea')).filter(function (other) {
      return other.type === given.type && other.name === given.name && other.id === given.id;
    })[given.place];
    if (!field) return false;
    if (given.type === 'checkbox' || given.type === 'radio') {
      if (field.checked !== given.checked) field.click();
      return true;
    }
    // What the member typed already stays.
    if (field === document.activeElement || field.value === given.value) return true;
    // The page's own framework, such as React, sees only a change through the original setter.
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, given.value);
    ['input', 'change'].forEach(function (name) { field.dispatchEvent(new Event(name, { bubbles: true })); });
    return true;
  }
  (function again(left, tries) {
    var missing = left.filter(function (given) { return !put(given); });
    if (missing.length && tries) setTimeout(function () { again(missing, tries - 1); }, ${REFILL_EVERY_MS});
  })(fields, ${REFILL_TRIES});
}`;

/** Runs in the phone's web view as text, so it must be complete alone. */
const putBack = `function (state) {
  state.local.forEach(function (item) { localStorage.setItem(item[0], item[1]); });
  state.session.forEach(function (item) { sessionStorage.setItem(item[0], item[1]); });
  location.replace(state.url);
}`;
