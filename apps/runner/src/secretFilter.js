/** Removes a secret from what the browser tells the agent. */

const NAMED_ENTITIES = { '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot', "'": 'apos' };
const HIDDEN = '[hidden]';

/** Shorter text, such as a card's security code, also occurs by chance. The caller must clear it from the page instead. */
const SHORTEST_SECRET = 6;

/** Matches the secret in plain, JSON, HTML and URL text, also when a page or a record mixes these forms. */
export function secretPattern(secret) {
  if (/^[\d -]+$/.test(secret)) {
    // A page often writes a card number with its own spaces.
    return new RegExp(`(?<!\\d)${[...secret.replace(/\D/g, '')].join('[ -]?')}(?!\\d)`, 'g');
  }
  return new RegExp([...secret].map(anyFormOf).join(''), 'g');
}

export const canHide = (text) => text.length >= SHORTEST_SECRET;

/** The message without the secrets and without any record of what a form sent. */
export function withoutSecrets(message, patterns) {
  const { params, result } = message;
  // A sent form is often base64, where a secret has no fixed form. The agent does not need the record.
  if (params?.request) {
    delete params.request.postData;
    delete params.request.postDataEntries;
  }
  const clean = (text) => patterns.reduce((safe, pattern) => safe.replace(pattern, HIDDEN), text);
  if (result?.base64Encoded) {
    const text = Buffer.from(result.body, 'base64').toString();
    if (clean(text) !== text) result.body = Buffer.from(clean(text)).toString('base64');
  }
  return JSON.stringify(message, (_, value) => (typeof value === 'string' ? clean(value) : value));
}

function anyFormOf(char) {
  const code = char.codePointAt(0);
  const forms = [
    escapeRegExp(char),
    `\\\\*${escapeRegExp(JSON.stringify(char).slice(1, -1))}`,
    [...Array(char.length).keys()].map((i) => `\\\\+u${ignoreCase(char.charCodeAt(i).toString(16).padStart(4, '0'))}`).join(''),
    `&#0*${code};`,
    `&#[xX]0*${ignoreCase(code.toString(16))};`,
    [...Buffer.from(char)].map((byte) => `%${ignoreCase(byte.toString(16).padStart(2, '0'))}`).join(''),
  ];
  if (NAMED_ENTITIES[char]) forms.unshift(`&${NAMED_ENTITIES[char]};`);
  if (char === '"' || char === '\\') forms.push(`\\\\+${escapeRegExp(char)}`);
  if (char === ' ') forms.push('\\+');
  return `(?:${forms.join('|')})`;
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
const ignoreCase = (hex) => hex.replace(/[a-f]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);
