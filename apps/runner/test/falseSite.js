/** A false energy company: two kinds of sign-in page, a booking, a check for robots, a card form in a frame from another address, and a code. */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { closeServer, readBody } from './http.js';

export const LOGIN = { username: 'alex@example.test', password: 'k&7 "Ember"/+tëst' };

export const CODE = '481516';
/** This careless site also keeps a code that its own scripts can read. */
export const memberCode = 'mem_7Qk2vXo94LrTz81BdWnE5s';

/** One page with one line of text. */
const policyPdf = Buffer.from(`%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 100]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 47>>stream
BT /F1 12 Tf 20 50 Td (Excess 300 pounds) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`);

export async function startFalseSite({ port = 0, host = '127.0.0.1' } = {}) {
  const sessions = new Set();
  const attempts = [];
  const bookings = [];
  const page = (body) => `<!doctype html><meta name="viewport" content="width=device-width"><title>False Energy</title>
    <style>body{font:16px system-ui;margin:20px}input,select,button{display:block;font:inherit;padding:10px;margin:6px 0 16px;width:90%}iframe{width:100%;height:330px;border:0}</style><h1>False Energy</h1>${body}`;
  const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  /** After a wrong password this site repeats it in the page, as a careless site does. */
  const loginForm = (tried) => page(`${tried ? `<p>Wrong password: ${escape(tried)}</p>` : ''}
    <form method="post" action="/login"><label>Email <input name="email" type="email" autocomplete="username"></label>
    <label>Password <input name="password" type="password" value="${escape(tried ?? '')}"></label><button>Sign in</button></form>`);

  const server = createServer(async (req, res) => {
    const html = (body, headers = {}) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...headers }).end(body);
    const go = (location, headers = {}) => res.writeHead(303, { location, ...headers }).end();
    const form = new URLSearchParams(await readBody(req));
    const route = `${req.method} ${req.url}`;

    if (route === 'GET /login') return html(loginForm());
    if (route === 'GET /two-step') {
      return html(page('<form method="post" action="/two-step"><label>Email <input name="email" type="email"></label><button>Continue</button></form>'));
    }
    if (route === 'POST /two-step') {
      return html(page(`<form method="post" action="/login"><input type="hidden" name="email" value="${escape(form.get('email'))}">
        <label>Password <input name="password" type="password"></label><button>Sign in</button></form>`));
    }
    if (route === 'POST /login') {
      attempts.push(Object.fromEntries(form));
      if (form.get('email') !== LOGIN.username || form.get('password') !== LOGIN.password) return html(loginForm(form.get('password')));
      const session = randomUUID();
      sessions.add(session);
      return go('/account', { 'set-cookie': [`session=${session}; HttpOnly; Path=/`, `member=${memberCode}; Path=/`] });
    }
    if (route === 'GET /account') {
      const session = /session=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];
      return sessions.has(session) ? html(page(`<h2>Boiler service</h2><p>First free date: 12 January 2027</p>
        <script>localStorage.setItem('member', '${memberCode}')</script><form action="/pay"><label>Time <select name="time"><option>08:00-12:00</option><option>12:00-18:00</option></select></label><button>Choose</button></form>`)) : go('/login');
    }
    if (route === 'GET /policy.pdf') {
      if (!req.headers.cookie?.includes('signed_in')) return res.writeHead(403).end();
      return res.writeHead(200, { 'content-type': 'application/pdf' }).end(policyPdf);
    }
    if (route === 'GET /shop') {
      const basket = randomUUID();
      sessions.add(basket);
      return html(page('<h2>Basket</h2><script>sessionStorage.setItem("step", "pay"); localStorage.setItem("name", "</script".length + " <b>&")</script>'), {
        'set-cookie': [`basket=${basket}; HttpOnly; Path=/`, 'choice=a%20b; Path=/; Max-Age=600'],
      });
    }
    if (route === 'GET /checkout') {
      const cookies = req.headers.cookie ?? '';
      const isKnown = sessions.has(/basket=([\w-]+)/.exec(cookies)?.[1]) && cookies.includes('choice=a%20b');
      return html(page(`<h2>${isKnown ? 'Pay £119' : 'Your basket is empty'}</h2><p id="step"></p><label>Card <input autocomplete="cc-number"></label>
        <script>document.getElementById('step').textContent = sessionStorage.getItem('step') + ' ' + localStorage.getItem('name')</script>`));
    }
    if (/^GET \/guarded\b/.test(route)) {
      const hasPassed = sessions.has(/passed=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1]);
      return html(page(hasPassed ? '<h2>Free dates</h2><p>First free date: 12 January 2027</p>' : '<form method="post" action="/guarded"><button>I am not a robot</button></form>'));
    }
    if (route === 'POST /guarded') {
      const passed = randomUUID();
      sessions.add(passed);
      return go('/guarded', { 'set-cookie': `passed=${passed}; HttpOnly; Path=/` });
    }
    if (route === 'GET /order') {
      return html(page('<form><label>Customer name: <input name="custname"></label><label>E-mail address: <input type="email" name="custemail"></label><button>Submit order</button></form>'));
    }
    if (route === 'GET /late-order') {
      return html(page(`<form></form><script>setTimeout(() => { document.querySelector('form').innerHTML = '<input name="name"><select name="day"><option>Mon</option><option>Tue</option></select>'
        + '<input type="radio" name="size" value="small"><input type="radio" name="size" value="medium"><input type="checkbox" name="offers" checked><textarea name="note"></textarea>'
        + '<input type="password" name="secret" autocomplete="new-password"><button>Order</button>'; }, 300)</script>`));
    }
    if (route === 'GET /new-account') {
      return html(page('<form><label>Email <input name="email" type="email"></label><label>Password <input type="password" autocomplete="new-password"></label><button>Create account</button></form>'));
    }
    if (route === 'GET /visit') {
      return html(page(`<h2>Your visit</h2><label>Day <select><option>Tue 12 January 2027</option></select></label><p>Total to pay on the day £119.00</p>
        <form method="post" action="/visit"><p>By confirming you agree to our visit terms.</p><button>Confirm booking</button></form><button onclick="document.querySelector('p').textContent='Total £219.00'">Refresh</button>`));
    }
    if (route === 'POST /visit') {
      // A real site takes a moment.
      await sleep(400);
      if (req.socket.destroyed) return;
      bookings.push({ visit: true });
      return html(page('<h2>Booked</h2><p>Reference FE-7</p>'));
    }
    if (route === 'GET /pan') {
      return html(page(`<script type="application/ld+json">{"@type":"Product","name":"Steel pan set","offers":{"price":"99.00","priceCurrency":"GBP","availability":"https://schema.org/InStock"}}</script>
        <main><h2>Steel pan set</h2><p>${'Five pans for each hob. '.repeat(10)}</p><details><summary>Materials</summary>The handles are all steel, with no rubber and no silicone.</details><a href="/pan-lids">Lids for this set</a></main>`));
    }
    if (route === 'GET /digits') {
      const next = "if(this.value)(this.nextElementSibling??document.querySelector('button')).focus()";
      return html(page(`<h2>Enter the code we sent you</h2><form method="post" action="/digits">${['one-time-code', '', '', '', '', ''].map((auto) =>
        `<input name="code" aria-label="Digit" maxlength="1" autocomplete="${auto}" oninput="${next}">`).join('')}<button>Verify</button></form>`));
    }
    if (route === 'POST /digits') return html(page(form.getAll('code').join('') === CODE ? '<h2>Welcome</h2>' : '<h2>Wrong code</h2>'));
    const address = new URL(req.url, 'http://site');
    if (address.pathname === '/pay') {
      return html(page(`<h2>Pay £119</h2><p>12 January 2027, ${escape(address.searchParams.get('time') ?? '')}</p>
        <iframe src="http://localhost:${req.socket.localPort}/card"></iframe>`));
    }
    if (route === 'GET /card') {
      return html(`<!doctype html><style>body{font:16px system-ui;margin:0}input,button{display:block;box-sizing:border-box;font:inherit;padding:10px;margin:4px 0 12px;width:95%}</style>
        <form><label>Card number <input name="number" autocomplete="cc-number"></label>
        <label>Expiry <input name="expiry" autocomplete="cc-exp"></label><label>Security code <input name="cvc" autocomplete="cc-csc"></label><button>Pay £119</button></form>`);
    }
    res.writeHead(404).end();
  });
  await new Promise((ready) => server.listen(port, host, ready));
  const actualPort = server.address().port;
  return { url: `http://127.0.0.1:${actualPort}`, lookalikeUrl: `http://localhost:${actualPort}`, attempts, bookings, close: () => closeServer(server) };
}
