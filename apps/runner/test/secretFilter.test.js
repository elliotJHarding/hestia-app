import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOGIN } from './falseSite.js';
import { secretPattern, tokensIn, withoutSecrets } from '../src/secretFilter.js';

const secret = LOGIN.password;
const formBody = new URLSearchParams({ password: secret }).toString();
const filtered = (message) => withoutSecrets(message, [secretPattern(secret)]);

const FORMS = {
  'plain text': secret,
  'JSON inside JSON': JSON.stringify({ secret }),
  'HTML with each character escaped': secret.replaceAll('&', '&amp;').replaceAll('"', '&quot;'),
  'HTML with only the ampersand escaped': secret.replaceAll('&', '&amp;'),
  'numbered HTML characters': [...secret].map((char) => `&#${char.codePointAt(0)};`).join(''),
  'a URL': encodeURIComponent(secret),
  'a URL in lower case': encodeURIComponent(secret).toLowerCase().replace('ember', 'Ember'),
  'a form body': formBody.slice('password='.length),
};
for (const [name, text] of Object.entries(FORMS)) {
  test(`hides the secret in ${name}`, () => {
    assert.equal(JSON.parse(filtered({ result: { value: `before ${text} after` } })).result.value.replaceAll('\\', ''),
      name === 'JSON inside JSON' ? 'before {"secret":"[hidden]"} after' : 'before [hidden] after');
  });
}

test('hides the secret in a base64 page body', () => {
  const { result } = JSON.parse(filtered({ result: { base64Encoded: true, body: Buffer.from(`<p>${secret}`).toString('base64') } }));
  assert.equal(Buffer.from(result.body, 'base64').toString(), '<p>[hidden]');
});

test('drops the record of a sent form', () => {
  const request = { url: 'https://a.test/login', postData: formBody, postDataEntries: [{ bytes: Buffer.from(formBody).toString('base64') }] };
  assert.deepEqual(JSON.parse(filtered({ method: 'Network.requestWillBeSent', params: { request } })).params.request, { url: request.url });
});

test('leaves other text as it is', () => {
  const message = { id: 1, result: { value: 'First free date: 12 January 2027 & "more"' } };
  assert.equal(filtered(message), JSON.stringify(message));
});

test('hides a card number that the page writes with spaces, but not a longer number', () => {
  const card = secretPattern('4242424242424242');
  assert.equal(withoutSecrets({ result: '4242 4242 4242 4242' }, [card]), '{"result":"[hidden]"}');
  assert.equal(withoutSecrets({ result: '14242424242424242' }, [card]), '{"result":"14242424242424242"}');
});

test('hides the long codes that keep a member signed in, inside any text', () => {
  const code = 'eyJhbGciOiJIUzI1NiJ9_a1b2c3';
  const message = { result: { value: `token=${code}; theme=dark; path=/a-very-long-but-ordinary-address` } };
  assert.equal(JSON.parse(withoutSecrets(message, [], new Set(tokensIn(`{"t":"${code}"}`)))).result.value,
    'token=[hidden]; theme=dark; path=/a-very-long-but-ordinary-address');
});

test('hides the cookies in the record of a request', () => {
  const params = { headers: { Cookie: 'a=1', 'set-cookie': 'b=2', Accept: '*/*' }, associatedCookies: [{ cookie: { name: 'a', value: '1' } }], headersText: 'Cookie: a=1' };
  assert.deepEqual(JSON.parse(filtered({ method: 'Network.requestWillBeSentExtraInfo', params })).params,
    { headers: { Cookie: '[hidden]', 'set-cookie': '[hidden]', Accept: '*/*' }, associatedCookies: [] });
});
