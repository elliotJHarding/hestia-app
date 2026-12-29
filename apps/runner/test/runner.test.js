import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { startChannel, toBytes } from '@meals_client/live/protocol';
import { startAgentTools } from '../src/agentTools.js';
import { startBrowserGate } from '../src/browserGate.js';
import { connectHestia } from '../src/hestia.js';
import { loadKeys } from '../src/keys.js';
import { createRunner } from '../src/runner.js';
import { startChrome } from './chrome.js';
import { startFalseHestia, TOKEN } from './falseHestia.js';
import { CARD, CODE, LOGIN, startFalseSite } from './falseSite.js';
import { openPhone, until } from './phone.js';

const GATE_TOKEN = 'gate-token';
const TOOLS_TOKEN = 'tools-token';
const folder = mkdtempSync(join(tmpdir(), 'hestia-runner-keys-'));
const keys = loadKeys(join(folder, 'keys.json'));
let agentChrome, memberChrome, memberBrowser, site, hestia, phone, tools, gate, runner, agentScript;

before(async () => {
  [agentChrome, memberChrome, site] = await Promise.all([startChrome(19340), startChrome(19341), startFalseSite()]);
  memberBrowser = await chromium.connectOverCDP(memberChrome.url);
});
after(async () => {
  await memberBrowser.close();
  agentChrome.close();
  memberChrome.close();
  await site.close();
  rmSync(folder, { recursive: true });
});

beforeEach(async () => {
  site.bookings.length = 0;
  hestia = await startFalseHestia();
  runner = createRunner({
    hestia: connectHestia({ apiUrl: hestia.url, token: TOKEN }), keys, runAgent, log: () => {}, allowHttp: true, lookEveryMs: 100, turnMs: 20_000,
    startBrowser: async (onStep) => {
      gate = await startBrowserGate({ browserUrl: agentChrome.url, agentToken: GATE_TOKEN, onStep });
      return { gate, close: async () => { await gate.close(); await closePages(); } };
    },
  });
  tools = await startAgentTools({ currentJob: runner.currentJob, token: TOOLS_TOKEN, waitStepMs: 500 });
  phone = await openPhone({ memberBrowser, agentChrome, hestia, pairing: keys.pairing });
});
afterEach(async () => { await phone.close(); await tools.close(); await hestia.close(); });

test('a member signs in, the agent chooses a time, and the member pays and enters a code', async () => {
  const agentSaw = [];
  agentScript = async (page) => {
    page.on('request', (request) => agentSaw.push(request.url(), request.postData() ?? ''));
    await page.goto(`${site.url}/login`);
    assert.match(await askMember('Sign in to see the free dates'), /gave it back/);
    await page.selectOption('select', '12:00-18:00');
    await page.click('button');
    assert.match(await askMember('Pay £119 for 12 January'), /gave it back/);
    await use('report_result', { done: true, text: await page.locator('p').innerText() });
  };
  const job = runner.next();

  const signIn = await phone.openTurn();
  assert.deepEqual([signIn.origin, signIn.reason], [site.url, 'Sign in to see the free dates']);
  await phone.signIn(LOGIN);
  await phone.tap('button');
  await phone.pageIsAt('/account');
  await phone.giveBack();
  await until('end of the first turn', () => hestia.job.status === 'WORKING');

  await phone.openTurn();
  await phone.type('Card number', CARD.number, 'iframe');
  await phone.type('Expiry', CARD.expiry, 'iframe');
  await phone.type('Security code', CARD.cvc, 'iframe');
  if (process.env.PICTURES) await phone.screen.screenshot({ path: `${process.env.PICTURES}/payment.png` });
  await phone.tap('button', 'iframe');
  await phone.pageIsAt('/code');
  await phone.type('Code', CODE);
  await phone.tap('button');
  await phone.pageIsAt('/confirm');
  await phone.giveBack();
  await job;

  assert.deepEqual(hestia.job.result, { done: true, text: 'Reference FE-2041, 12 January 2027' });
  assert.deepEqual(site.bookings, [{ card: CARD, code: CODE }]);
  for (const secret of [LOGIN.password, CARD.number, CODE]) {
    assert.ok(![...hestia.seen, ...agentSaw].some((record) => record.includes(secret)), `${secret} was visible`);
  }
});

test('an unsteady tap still taps, also directly after a long scroll', async () => {
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    await askMember('Sign in');
  };
  const job = runner.next();
  await phone.openTurn();
  await phone.touch('h1, p, label', Array.from({ length: 150 }, (_, step) => [0, step < 75 ? -3 : 3]));
  const start = Date.now();
  await phone.touch('label:has-text("Email") input', [[4, 2], [5, 2], [5, 3]]);
  await until('form for the field', () => phone.field());
  assert.ok(Date.now() - start < 1_000, `The form came after ${Date.now() - start} ms`);
  await phone.giveBack();
  await job;
});

test('a second connection of the agent works, and also waits during the turn', async () => {
  const outcomes = [];
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    const second = await connectAgent();
    const title = () => second.contexts()[0].pages().find((candidate) => candidate.url().endsWith('/login')).title();
    outcomes.push(await title());
    await use('ask_member', { reason: 'Sign in' });
    outcomes.push((await fetch(`${gate.url}/json/list`, { headers: agentHeaders })).status);
    const reading = title();
    outcomes.push(await Promise.race([reading, sleep(400, 'waits')]));
    await use('wait_for_member');
    outcomes.push(await reading);
    await second.close();
    outcomes.push(await page.title());
  };
  const job = runner.next();
  await phone.openTurn();
  await sleep(1_200);
  await phone.giveBack();
  await job;
  assert.deepEqual(outcomes, ['False Energy', 503, 'waits', 'False Energy', 'False Energy']);
});

test('the agent cannot read during the turn, and finds no login afterwards', async () => {
  let read = null;
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    await use('ask_member', { reason: 'Sign in' });
    read = await page.inputValue('[name=password]');
  };
  const job = runner.next();
  await phone.openTurn();
  await phone.signIn(LOGIN);
  // Longer than the first step of ask_member, so the agent now tries to read.
  await sleep(900);
  assert.equal(read, null);
  await phone.giveBack();
  await job;
  assert.equal(read, '');
});

test('the gate refuses final presses by mouse and by keyboard, and permits the others', async () => {
  const pressed = [];
  agentScript = async (page) => {
    await page.exposeFunction('pressed', (name) => pressed.push(name));
    await page.goto(`${site.url}/two-step`);
    await page.setContent(`<button onclick="pressed('dates')">Show dates</button><button onclick="pressed('pay')"><b>Pay £119</b></button>
      <form onsubmit="pressed('form'); return false"><input name="email"><input type="submit" value="Confirm booking"></form>
      <iframe srcdoc="<button onclick=&quot;parent.pressed('frame')&quot;>Place order</button>"></iframe>`);
    await page.click('text=Show dates');
    const isRefused = async (label, tool = 'ask_member') => assert.match(await page.getByRole('alert').innerText(), new RegExp(`"${label}".*Call ${tool}`));
    await page.click('text=Pay');
    await isRefused('Pay £119');
    await page.press('[name=email]', 'Enter');
    await isRefused('Confirm booking', 'ask_approval');
    await page.frameLocator('iframe').locator('button').click();
    await isRefused('Place order');
  };
  await runner.next();
  assert.deepEqual(pressed, ['dates']);
});

test('a press opens the next page in the member’s turn, also when the agent’s client checks each address', async () => {
  agentScript = async (page) => {
    await page.route('**/*', (route) => route.continue());
    await page.goto(`${site.url}/login`);
    await askMember('Sign in');
  };
  const job = runner.next();
  await phone.openTurn();
  await phone.signIn(LOGIN);
  await phone.tap('button');
  await phone.pageIsAt('/account');
  await phone.giveBack();
  await job;
});

test('the member comes back to the same page after the connection is lost', async () => {
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    await use('report_result', { done: true, text: await askMember('Sign in') });
  };
  const job = runner.next();
  await phone.openTurn();
  hestia.dropConnections();
  await phone.screen.waitForFunction(() => document.getElementById('status').textContent !== '');
  await phone.seesPage();
  await phone.giveBack();
  await job;
  assert.match(hestia.job.result.text, /gave it back/);
});

test('a job that a member stops ends the turn and the agent', async () => {
  let outcome;
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    outcome = await askMember('Sign in');
  };
  const job = runner.next();
  await phone.openTurn();
  hestia.job.status = 'STOPPED';
  await job;
  // The job can end before the agent asks again.
  assert.match(await until('outcome', () => outcome), /stopped the job|job is over/);
  assert.equal(hestia.job.result, null);
  const connections = hestia.runnerConnections();
  await sleep(2_500);
  assert.equal(hestia.runnerConnections(), connections, 'The runner still connects for a job that is over');
});

for (const [what, path] of [['on one page', '/login'], ['on two pages', '/two-step']]) {
  test(`the member signs in from the chat, ${what}, and the agent never gets the password`, async () => {
    let answer, text;
    agentScript = async (page) => {
      await page.goto(`${site.url}${path}`);
      answer = await ask('ask_sign_in', { reason: 'Sign in to see the free dates' });
      text = await page.innerText('body');
    };
    const job = runner.next();
    const turn = await phone.openInChat();
    assert.deepEqual([turn.kind, turn.origin], ['sign_in', site.url]);
    await phone.answer({ type: 'sign_in', ...LOGIN });
    await job;
    assert.match(answer, /login was entered/);
    assert.match(text, /First free date/);
    assert.deepEqual(hestia.job.steps.slice(-2), ['Asked you to sign in', 'Entered your login']);
    assert.ok(!hestia.seen.some((record) => record.includes(LOGIN.password)));
  });
}

test('the agent must try the sign-in form in the chat before it hands over the page', async () => {
  let answer;
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    answer = await callTool('ask_member', { reason: 'Sign in' });
  };
  await runner.next();
  assert.match(answer, /Call ask_sign_in/);
  assert.equal(hestia.job.turn, null);
});

test('the member gives a code in the chat, and a site with a field for each digit gets it', async () => {
  let text;
  agentScript = async (page) => {
    await page.goto(`${site.url}/digits`);
    await ask('ask_code', { reason: 'False Energy sent you a code' });
    text = await page.innerText('body');
  };
  const job = runner.next();
  assert.equal((await phone.openInChat()).kind, 'code');
  await phone.answer({ type: 'code', value: CODE });
  await job;
  assert.match(text, /Welcome/);
});

const VISIT = [{ label: 'Date', value: 'Tue 12 January 2027' }, { label: 'Price', value: '£119.00' }];
const askToBook = (facts = VISIT, button = 'Confirm booking') => ask('ask_approval', { reason: 'Shall I book it?', button, facts });

test('the runner presses the final button once, after the member approves what the page shows', async () => {
  let answer;
  agentScript = async (page) => {
    await page.goto(`${site.url}/visit`);
    answer = await askToBook();
    // An agent that moves on at once must not cancel the press.
    await page.goto(`${site.url}/visit`);
    await page.click('text=Confirm booking');
  };
  const job = runner.next();
  const turn = await phone.openInChat();
  assert.deepEqual([turn.kind, turn.button, turn.facts, turn.terms], ['approve', 'Confirm booking', VISIT, 'By confirming you agree to our visit terms.']);
  await phone.answer({ type: 'approve' });
  await job;
  assert.match(answer, /pressed the button/);
  assert.equal(site.bookings.length, 1, 'Not exactly one booking');
});

test('the member is not asked to approve what the page does not show, or what takes money', async () => {
  const answers = [];
  agentScript = async (page) => {
    await page.goto(`${site.url}/visit`);
    answers.push(await askToBook([VISIT[0], { label: 'Price', value: '£99.00' }]));
    answers.push(await askToBook([VISIT[0]]));
    answers.push(await askToBook([VISIT[1]]));
    answers.push(await askToBook(VISIT, 'Confirm'));
    await page.goto(`${site.url}/pay?time=noon`);
    answers.push(await askToBook([], 'Pay £119'));
    await page.goto(`${site.url}/account`);
    answers.push(await ask('ask_code', { reason: 'A code' }));
  };
  await runner.next();
  const expected = [/not on this page/, /not in your facts/, /not in your facts/, /exactly one button/, /take money/, /field for a code/];
  // The page goes to the sign-in form, which has no field for a code.
  answers.forEach((answer, index) => assert.match(answer, expected[index]));
  assert.equal(hestia.job.turn, null);
});

test('a page that changed after the question is not pressed', async () => {
  let answer;
  agentScript = async (page) => {
    await page.goto(`${site.url}/visit`);
    answer = await askToBook();
  };
  const job = runner.next();
  await phone.openInChat();
  await phone.changePage(() => { document.querySelector('p').textContent = 'Total £219.00'; });
  await phone.answer({ type: 'approve' });
  await job;
  assert.match(answer, /did nothing/);
  assert.equal(site.bookings.length, 0);
});

test('a member can open the whole page instead, and give it back', async () => {
  let answer;
  agentScript = async (page) => {
    await page.goto(`${site.url}/visit`);
    answer = await askToBook();
  };
  const job = runner.next();
  await phone.openInChat();
  await phone.openTurn();
  await phone.giveBack();
  await job;
  assert.match(answer, /gave it back/);
});

test('the member pays on the real page on their phone, with the same basket', async () => {
  let answer;
  agentScript = async (page) => {
    await page.goto(`${site.url}/shop`);
    await page.goto(`${site.url}/checkout`);
    answer = await askMember('Please pay £119');
  };
  const job = runner.next();
  assert.equal((await phone.openInChat()).pays, true);
  const real = await phone.openRealPage();
  assert.equal(await real.innerText('h2'), 'Pay £119');
  assert.equal(await real.innerText('#step'), 'pay 8 <b>&');
  await phone.answer({ type: 'paid', url: `${site.url}/thanks`, text: 'Paid. Reference FE-9' });
  await job;
  assert.match(answer, /Do not pay or submit it again.*FE-9/s);
  assert.equal(hestia.job.steps.at(-1), 'You finished it on your phone');
  assert.ok(!hestia.seen.some((record) => record.includes('basket=')));
});

test('a phone cannot approve a turn that asks for something else', async () => {
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    await ask('ask_sign_in', { reason: 'Sign in' });
  };
  const job = runner.next();
  await phone.openInChat();
  await phone.answer({ type: 'approve' });
  await sleep(500);
  assert.equal(hestia.job.status, 'NEEDS_MEMBER');
  hestia.job.status = 'STOPPED';
  await job;
});

test('the next job waits until the agent of a stopped job ends', async () => {
  let endAgent;
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    await askMember('Sign in');
    await new Promise((end) => { endAgent = end; });
  };
  const job = runner.next();
  await phone.openTurn();
  hestia.job.status = 'STOPPED';
  await job;
  await until('end of the turn', () => endAgent);

  assert.equal(await use('report_result', { done: true, text: 'Late' }), 'The job is over. Do nothing more.');
  agentScript = async () => { await use('report_result', { done: true, text: 'The next job' }); };
  hestia.job.status = 'WAITING';
  const nextJob = runner.next();
  await sleep(300);
  assert.equal(hestia.job.status, 'WAITING');
  endAgent();
  await nextJob;
  assert.equal(hestia.job.result.text, 'The next job');
});

test('the member sees each step, in words that hold no typed value', async () => {
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    await sleep(2_300);
    await page.fill('[name=email]', 'alex@example.com');
    await sleep(500);
    await askMember('Sign in');
    await page.setContent('<label>Name: <input name=a></label><label>Postcode * <input name=b></label><button>Show dates</button><button>Pay £119</button>');
    await page.fill('[name=a]', 'Alex');
    await page.fill('[name=b]', 'EX1 2AB');
    await page.click('text=Show dates');
    await page.click('text=Pay');
    await use('report_result', { done: false, text: 'Not paid' });
  };
  const job = runner.next();
  await phone.openTurn();
  await phone.signIn(LOGIN);
  await phone.giveBack();
  await job;
  assert.deepEqual(hestia.job.steps, [
    `Opened “False Energy” on ${new URL(site.url).host}`, 'Filled in “Email”', 'Handed the page to you', 'Took the page back',
    'Filled in “Name”', 'Filled in “Postcode”', 'Pressed “Show dates”', 'Left “Pay £119” for you to press',
  ]);
});

test('the member can watch the agent work, on each page, but cannot touch it', async () => {
  let email;
  let size;
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    size = await page.evaluate(() => innerWidth);
    await until('member who watches', () => watches);
    await phone.tap('button');
    await phone.screen.evaluate(() => window.hestia.answer({ type: 'text', value: 'mallory@example.com', secret: false }));
    await sleep(500);
    email = await page.inputValue('[name=email]');
    assert.equal(await page.evaluate(() => innerWidth), size);
    onFirstPage = await pictures();
    await page.goto(`${site.url}/two-step`);
    await sleep(2_500);
  };
  let watches = false;
  let onFirstPage;
  const pictures = () => phone.screen.evaluate(() => window.pictures);
  const job = runner.next();
  const { watch, origin } = await phone.open('watch');
  assert.deepEqual([watch, origin], [true, '']);
  watches = true;
  await job;
  assert.equal(email, '');
  assert.ok(await pictures() > onFirstPage, 'The second page gave no picture');
});

test('a member who watches gets their turn, and can watch again after it', async () => {
  let goOn;
  let watched = false;
  agentScript = async (page) => {
    await page.goto(`${site.url}/login`);
    await until('member who watches', () => watched);
    await askMember('Sign in');
    await new Promise((resolve) => { goOn = resolve; });
  };
  const job = runner.next();
  await phone.open('watch');
  watched = true;
  await phone.openTurn();
  await phone.giveBack();
  await until('end of the turn', () => goOn);
  await phone.open('watch');
  goOn();
  await job;
});

test('a phone that is not paired gets no picture', async () => {
  agentScript = async (page) => { await page.goto(`${site.url}/login`); await askMember('Sign in'); };
  const job = runner.next();
  const turn = await until('turn', () => hestia.job.turn);
  const stranger = new WebSocket(hestia.memberUrl);
  let received = 0;
  stranger.onmessage = () => { received++; };
  await new Promise((open) => { stranger.onopen = open; });
  const { hello, channel } = startChannel(JSON.parse(turn.body), { ...keys.pairing, secret: 'guess' });
  stranger.send(hello);
  stranger.send(channel.seal(toBytes('{"type":"size","width":390,"height":600}')));
  await sleep(600);
  assert.equal(received, 0);
  hestia.job.status = 'STOPPED';
  await job;
});

test('an agent that ends without a result gives a failed job', async () => {
  agentScript = async () => {};
  await runner.next();
  assert.equal(hestia.job.result.done, false);
});

test('the browser and the tools need their tokens, and the keys are private', async () => {
  agentScript = async () => {
    assert.equal((await fetch(`${gate.url}/json/version`)).status, 401);
    assert.equal((await fetch(tools.url, { method: 'POST', body: '{}' })).status, 401);
  };
  await runner.next();
  assert.equal(statSync(join(folder, 'keys.json')).mode & 0o777, 0o600);
  assert.deepEqual(loadKeys(join(folder, 'keys.json')).pairing, keys.pairing);
});

const agentHeaders = { authorization: `Bearer ${GATE_TOKEN}` };
const connectAgent = () => chromium.connectOverCDP(gate.url, { headers: agentHeaders });

/** The agent of these tests: a script with the gate's browser and the two tools. */
async function runAgent() {
  const browser = await connectAgent();
  const page = await browser.contexts()[0].newPage();
  page.setDefaultTimeout(15_000);
  try {
    await agentScript(page);
  } finally {
    await page.close().catch(() => {});
    await browser.close();
  }
}

/** Each real job has a new browser. These tests share one, so a job must leave no page in it. */
async function closePages() {
  const direct = await chromium.connectOverCDP(agentChrome.url);
  await Promise.all(direct.contexts()[0].pages().filter((page) => page.url().startsWith('http')).map((page) => page.close()));
  await direct.close();
}

/** On a page with a sign-in form, the runner first sends the agent to the easier tool. Most tests want the page. */
async function use(name, input) {
  const answer = await callTool(name, input);
  return name === 'ask_member' && /Call ask_sign_in/.test(answer) ? callTool(name, input) : answer;
}

async function callTool(name, input = {}) {
  const response = await fetch(tools.url, {
    method: 'POST', headers: { authorization: `Bearer ${TOOLS_TOKEN}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: input } }),
  });
  return (await response.json()).result.content[0].text;
}

const askMember = (reason) => ask('ask_member', { reason });

async function ask(tool, input) {
  let answer = await use(tool, input);
  while (answer.includes('not finished yet')) answer = await use('wait_for_member');
  return answer;
}
