import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNamedIn, mayKeep, ownPartOf, readCookie, siteOf, writeCookie } from '@meals_client/live/sites';
import { lock, newVaultKey, unlock } from '@meals_client/live/vault';
import { plainAddress } from '../src/realPage.js';

test('a site is all that one owner has', () => {
  assert.deepEqual(['https://id.britishgas.co.uk/login', 'https://alex.github.io', 'http://127.0.0.1:80'].map(siteOf), ['britishgas.co.uk', 'alex.github.io', '127.0.0.1']);
});

test('nothing of a bank or an email provider is kept', () => {
  assert.deepEqual(['google.com', 'google.co.uk', 'live.com', 'lloydsbank.co.uk', 'paypal.com'].filter(mayKeep), []);
  assert.ok(['britishgas.co.uk', 'tesco.com', 'livenation.co.uk'].every(mayKeep));
});

test('the brief names a site by its words, and never by an email address', () => {
  const brief = 'Book a boiler service with British Gas, not Sainsbury’s.\nEmail: alex@octopus.energy';
  assert.deepEqual(['britishgas.co.uk', 'sainsburys.co.uk', 'octopus.energy', 'gas.example', 'itishgas.com'].filter((site) => isNamedIn(brief, site)),
    ['britishgas.co.uk', 'sainsburys.co.uk', 'gas.example']);
});

test('a session has nothing of another site', () => {
  const cookies = ['.shop.example', 'www.shop.example', 'evilshop.example', 'example'].map((domain) => ({ name: 'a', domain }));
  const storage = ['https://www.shop.example', 'https://shop.example.evil.test'].map((origin) => ({ origin, items: [] }));
  const own = ownPartOf({ site: 'shop.example', cookies, storage });
  assert.deepEqual([own.cookies.map(({ domain }) => domain), own.storage.map(({ origin }) => origin)], [['.shop.example', 'www.shop.example'], ['https://www.shop.example']]);
});

test('a cookie goes through Android’s cookie store and stays the same', () => {
  const cookie = { name: 'id', value: 'a=b', domain: 'www.shop.example', path: '/', secure: true, httpOnly: true, sameSite: 'None', expires: 1_900_000_000, partitioned: true };
  const { url, line } = writeCookie(cookie);
  assert.deepEqual(readCookie(line, url), cookie);
  assert.match(writeCookie({ ...cookie, domain: '.shop.example' }).line, /domain=shop\.example/);
  assert.equal(readCookie('id=1; domain=.shop.example; path=/', url).domain, '.shop.example');
});

test('an address keeps the name of a product, and loses what can open an account', () => {
  const plain = (path) => plainAddress(`https://www.shop.example${path}`);
  assert.equal(plain('/smeg-klf03-electric-kettle-1-7l-black/p2087?token=abc#top'), 'https://www.shop.example/smeg-klf03-electric-kettle-1-7l-black/p2087');
  for (const secret of ['3f2b8c1e-9d4a-4b7e-8a21-5c6d7e8f9a0b', 'Zk3-a9Xq_7LmP2-vT8rQw5nB', 'a8f3k2m9q7x1z5w4b6n8c2v3']) {
    assert.equal(plain(`/order/${secret}`), 'https://www.shop.example');
  }
});

test('only the right key opens the locked file, and only when nobody changed it', () => {
  const key = newVaultKey();
  const locked = lock('Emma’s sites', key);
  assert.equal(unlock(locked, key), 'Emma’s sites');
  assert.equal(unlock(locked, newVaultKey()), null);
  locked[locked.length - 1] ^= 1;
  assert.equal(unlock(locked, key), null);
});
