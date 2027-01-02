/** hestia-server's web jobs, as the runner and the phone see them. `seen` is all that the server could read. */
import { createServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { viewerHtml } from '@meals_client/live/viewerHtml';
import { closeServer, readBody } from './http.js';

export const TOKEN = 'runner-token';

export async function startFalseHestia() {
  const job = { id: 'job-1', brief: 'Book a boiler service.', lookUp: false, status: 'WAITING', turn: null, watch: null, steps: [], result: null, questions: null, news: null };
  const seen = [];
  const sides = {};
  let runnerConnections = 0;
  const server = createServer(async (req, res) => {
    const text = await readBody(req);
    seen.push(text);
    const answer = (value) => res.writeHead(value ? 200 : 204, { 'content-type': 'application/json' }).end(value && JSON.stringify(value));
    if (req.url === '/view') return res.writeHead(200, { 'content-type': 'text/html' }).end(viewerHtml);
    if (req.headers.authorization !== `Bearer ${TOKEN}`) return res.writeHead(401).end();
    const route = `${req.method} ${req.url.replace('/runner/jobs', '').replace(job.id, ':id')}`;
    if (route === 'POST /next') {
      if (job.status !== 'WAITING') return answer(null);
      job.status = 'WORKING';
      return answer({ id: job.id, brief: job.brief, lookUp: job.lookUp, ...(job.said && { said: job.said }) });
    }
    if (route === 'PUT /:id/questions') {
      if (job.refusal) return res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ detail: job.refusal }));
      Object.assign(job, { status: 'NEEDS_MEMBER', questions: JSON.parse(text) });
    }
    if (route === 'POST /:id/news') {
      const taken = job.news;
      job.news = null;
      return answer({ text: taken });
    }
    if (route === 'PUT /:id/turn' && ['WORKING', 'NEEDS_MEMBER'].includes(job.status)) Object.assign(job, { status: 'NEEDS_MEMBER', turn: JSON.parse(text).turn });
    if (route === 'DELETE /:id/turn' && job.status === 'NEEDS_MEMBER') Object.assign(job, { status: 'WORKING', turn: null, questions: null });
    if (route === 'PUT /:id/watch') job.watch = JSON.parse(text).turn;
    if (route === 'POST /:id/steps') {
      job.steps.push(JSON.parse(text).text);
      return answer(null);
    }
    if (route === 'POST /:id/result') {
      if (job.status !== 'STOPPED') Object.assign(job, { status: 'ENDED', result: JSON.parse(text) });
      return answer(null);
    }
    answer({ status: job.status, asking: !!job.questions, hasNews: !!job.news });
  });
  new WebSocketServer({ server }).on('connection', (socket, req) => {
    const [side, other] = req.url.startsWith('/runner/') ? ['runner', 'member'] : ['member', 'runner'];
    if (side === 'runner') runnerConnections += 1;
    sides[side]?.close();
    sides[side] = socket;
    socket.on('message', (data, isBinary) => { seen.push(data.toString('latin1')); sides[other]?.send(data, { binary: isBinary }); });
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  const url = `http://127.0.0.1:${server.address().port}`;
  return {
    url, job, seen,
    /** The member answers the questions of the page, in the chat. */
    answerQuestions: (words) => Object.assign(job, { status: 'WORKING', questions: null, news: words }),
    /** How many connections the runner opened. */
    runnerConnections: () => runnerConnections,
    memberUrl: `${url.replace('http', 'ws')}/live/${job.id}`,
    isMemberThere: () => sides.member?.readyState === WebSocket.OPEN,
    dropConnections: () => Object.values(sides).forEach((socket) => socket.close()),
    close: () => {
      Object.values(sides).forEach((socket) => socket.terminate());
      return closeServer(server);
    },
  };
}
