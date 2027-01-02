/** One control connection (CDP) to the browser, on which the gate sends its own commands too. */

/** Far above the numbers that an agent's client counts up to. */
const FIRST_GATE_COMMAND = 1_000_000_000;
const COMMAND_TIMEOUT_MS = 5_000;

export class BrowserConnection {
  #socket;
  #onMessage;
  #waiting = new Map();
  #nextCommand = FIRST_GATE_COMMAND;
  #pages = new Map();

  /** onMessage gets every message that does not answer one of the gate's own commands. */
  constructor(socket, onMessage = (message) => this.#toPage(message)) {
    this.#socket = socket;
    this.#onMessage = onMessage;
    this.opened = new Promise((open, failed) => { socket.once('open', open); socket.once('error', failed); });
    this.opened.catch(() => {});
    socket.on('message', (data) => this.#receive(JSON.parse(data.toString())));
    socket.on('error', () => {});
    socket.on('close', () => this.end());
  }

  get isOpen() { return this.#socket.readyState === this.#socket.OPEN; }

  /** Sends a message as it is. */
  pass(text) { this.#socket.send(text); }

  /** Sends a command to a session, or to the browser when there is none. */
  send(sessionId, method, params, timeoutMs = COMMAND_TIMEOUT_MS) {
    const id = this.#nextCommand++;
    return new Promise((resolve, reject) => {
      if (!this.isOpen) return reject(new Error('The browser connection ended'));
      const timer = setTimeout(() => { this.#waiting.delete(id); reject(new Error(`${method} timed out`)); }, timeoutMs);
      const settle = (then) => (value) => { clearTimeout(timer); then(value); };
      this.#waiting.set(id, { resolve: settle(resolve), reject: settle(reject) });
      this.#socket.send(JSON.stringify({ id, sessionId, method, params }));
    });
  }

  /** Runs a function in the page and returns its result. Fails while the page changes. */
  async run(sessionId, fn, ...args) {
    const { result, exceptionDetails } = await this.send(sessionId, 'Runtime.evaluate', {
      expression: `(${fn})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true,
    });
    if (exceptionDetails) throw new Error('The page refused the command');
    return result.value;
  }

  /** The page, and each frame that the browser keeps in its own process, such as a card form. */
  async attach(targetId) {
    const { sessionId } = await this.send(undefined, 'Target.attachToTarget', { targetId, flatten: true });
    const frames = new Set();
    const page = {
      onEvent: () => {},
      send: (method, params, timeoutMs) => this.send(sessionId, method, params, timeoutMs),
      run: (fn, ...args) => this.run(sessionId, fn, ...args),
      /** The result of the function in the page and in each frame. Null where it fails. */
      runInAll: (fn, ...args) => Promise.all([sessionId, ...frames].map((session) => this.run(session, fn, ...args).catch(() => null))),
      close: async () => {
        await this.send(undefined, 'Target.detachFromTarget', { sessionId }).catch(() => {});
        for (const session of [sessionId, ...frames]) this.#pages.delete(session);
      },
    };
    this.#pages.set(sessionId, { page, frames });
    await this.send(sessionId, 'Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
    return page;
  }

  end() {
    this.#socket.close();
    for (const { reject } of this.#waiting.values()) reject(new Error('The browser connection ended'));
    this.#waiting.clear();
  }

  #receive(message) {
    if (!(message.id >= FIRST_GATE_COMMAND)) return this.#onMessage(message);
    const waiting = this.#waiting.get(message.id);
    this.#waiting.delete(message.id);
    if (message.error) waiting?.reject(new Error(message.error.message));
    else waiting?.resolve(message.result);
  }

  #toPage({ sessionId, method, params }) {
    const attached = this.#pages.get(sessionId);
    if (!attached) return;
    if (method === 'Target.attachedToTarget') {
      this.#pages.set(params.sessionId, attached);
      attached.frames.add(params.sessionId);
    } else if (method === 'Target.detachedFromTarget') attached.frames.delete(params.sessionId);
    else attached.page.onEvent({ method, params });
  }
}
