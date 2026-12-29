export async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString();
}

export function closeServer(server) {
  server.closeAllConnections();
  return new Promise((done) => server.close(done));
}
