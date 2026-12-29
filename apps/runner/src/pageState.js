/** What the member's phone needs to open the same page: the address, and what the site keeps in the browser for it. */
const LARGEST_STATE = 1_000_000;

const readStorage = () => ({ url: location.href, local: Object.entries(localStorage), session: Object.entries(sessionStorage) });

/** Null when the site keeps too much. The member then uses the page in the runner's browser. */
export async function readPageState(page) {
  const storage = await page.run(readStorage);
  const { cookies } = await page.send('Network.getCookies', { urls: [storage.url] });
  const state = {
    ...storage,
    cookies: cookies.map(({ name, value, domain, path, secure, sameSite, expires }) => ({ name, value, domain, path, secure, sameSite, expires })),
  };
  return JSON.stringify(state).length > LARGEST_STATE ? null : state;
}
