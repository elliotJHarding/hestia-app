/**
 * The runner agent's two tools besides its browser, as a small MCP server (JSON answers, no sessions).
 * A member can need many minutes, and a tool call cannot wait that long. So the agent asks once and then waits in steps.
 */
import { createServer } from 'node:http';
import { OUTCOMES } from './memberTurn.js';

const WAIT_STEP_MS = 40_000;
const text = (description) => ({ type: 'string', description });

const TOOLS = [
  {
    name: 'ask_member',
    description: 'Gives the open page to the member, for example to sign in, to pay, to enter a code or to press a final '
      + 'button. You cannot see or use the page until they give it back. Prepare the page first, so that they do the least.',
    inputSchema: { type: 'object', required: ['reason'], properties: { reason: text('Two short sentences for the member, in plain words. First what you did, then the one thing that they must do on this page and why. Example: I’ve filled in the booking for Tue 12 January at £119. Please check it and tap “Confirm booking”.') } },
  },
  { name: 'wait_for_member', description: 'Waits for the member after ask_member said that they are not finished.', inputSchema: { type: 'object', properties: {} } },
  {
    name: 'report_result',
    description: 'Ends the job. Call it once, as your last step.',
    inputSchema: {
      type: 'object', required: ['done', 'text'],
      properties: {
        done: { type: 'boolean', description: 'True only when the brief is complete, and a page showed it.' },
        text: text('For the member, at most 5 short lines: what is booked or found, the price, the date, the reference. If not done: what stopped you, and what they can do.'),
      },
    },
  },
];

/** currentJob gives { giveTurn(reason), report({done, text}) }, or null when no job runs. */
export async function startAgentTools({ currentJob, token, port = 0, host = '127.0.0.1', waitStepMs = WAIT_STEP_MS }) {
  let turn = null;

  async function waitStep() {
    const waiting = turn;
    const outcome = await Promise.race([waiting, new Promise((later) => { setTimeout(later, waitStepMs, null).unref(); })]);
    if (!outcome) return 'The member is not finished yet. Call wait_for_member.';
    if (turn === waiting) turn = null;
    return OUTCOMES[outcome] ?? outcome;
  }

  async function use(name, input) {
    const job = currentJob();
    if (!job) return 'The job is over. Do nothing more.';
    if (name === 'report_result') {
      job.report({ done: input.done === true, text: String(input.text ?? '').slice(0, 2_000) });
      return 'The member has the result. The job is over.';
    }
    if (name === 'ask_member') {
      turn ??= job.giveTurn(String(input.reason ?? '')).catch((error) => `The page could not be given to the member: ${error.message}`);
      return waitStep();
    }
    if (name === 'wait_for_member') return turn ? waitStep() : 'You did not ask the member for anything.';
    throw new Error(`There is no tool ${name}`);
  }

  async function answer({ method, params }) {
    if (method === 'initialize') {
      return { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'hestia-runner', version: '0.1.0' } };
    }
    if (method === 'ping') return {};
    if (method === 'tools/list') return { tools: TOOLS };
    if (method === 'tools/call') return { content: [{ type: 'text', text: await use(params.name, params.arguments ?? {}) }] };
    throw new Error(`Unknown method ${method}`);
  }

  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== `Bearer ${token}`) return res.writeHead(401).end();
    if (req.method !== 'POST') return res.writeHead(405).end();
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    let message;
    try { message = JSON.parse(Buffer.concat(chunks)); } catch { return res.writeHead(400).end(); }
    // A notification gets no answer.
    if (message.id === undefined) return res.writeHead(202).end();
    const reply = await answer(message).then((result) => ({ result }), (error) => ({ error: { code: -32603, message: error.message } }));
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', id: message.id, ...reply }));
  });
  await new Promise((ready) => server.listen(port, host, ready));
  return {
    url: `http://${host}:${server.address().port}`,
    /** A turn never goes over to the next job. */
    forgetTurn: () => { turn = null; },
    close: () => { server.closeAllConnections(); return new Promise((done) => server.close(done)); },
  };
}
