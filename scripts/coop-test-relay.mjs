// Local test transport, not a production service.
import {createServer} from 'node:http';
export function relay({ drop = 0 } = {}) {
  const boxes = new Map();
  const presence = new Map();
  let seq = 0;
  const readBody = async (req) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString() || '{}');
  };
  const present = (code) => {
    const now = Date.now();
    const box = presence.get(code) || new Map();
    for (const [id, entry] of box) if (now - entry.at > 8000) box.delete(id);
    presence.set(code, box);
    return [...box.values()].map((entry) => ({ ...entry.payload, id: entry.payload?.id || entry.id }));
  };
  const server = createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'content-type');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    const url = new URL(req.url, 'http://relay.local');
    if (req.method === 'POST' && url.pathname === '/pub') {
      const body = await readBody(req);
      // Window and snapshot bodies travel as link messages. Dropping some of
      // them is the loss a slow guest sees. Lobby traffic is not a link.
      // Drop whole window packets. Snapshot chunks stay, so a missed window
      // can still be rebuilt once the guest asks.
      if (drop && body.message?.t === 'link' && !body.message.chunk && Math.random() < drop) {
        res.writeHead(204); res.end(); return;
      }
      const list = boxes.get(body.code) || [];
      list.push({ id: ++seq, message: body.message });
      boxes.set(body.code, list.slice(-4000));
      res.writeHead(204); res.end(); return;
    }
    if (req.method === 'POST' && url.pathname === '/presence') {
      const body = await readBody(req);
      const box = presence.get(body.code) || new Map();
      box.set(body.id, { id: body.id, payload: body.payload || { id: body.id }, at: Date.now() });
      presence.set(body.code, box);
      res.writeHead(204); res.end(); return;
    }
    if (url.pathname === '/poll') {
      const code = url.searchParams.get('code');
      const after = Number(url.searchParams.get('after') || 0);
      const all = (boxes.get(code) || []).filter((entry) => entry.id > after);
      // A fresh page polls from zero. Hand it the live tail, not the match
      // backlog, or it replays the original begin and starts at frame 0.
      const list = after === 0 && all.length > 40 ? all.slice(-40) : all;
      const cursor = list.length ? list.at(-1).id : after;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        cursor,
        messages: list.map((entry) => entry.message),
        presence: present(code),
      }));
      return;
    }
    res.writeHead(404); res.end();
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({
      server,
      url: `http://127.0.0.1:${server.address().port}`,
    }));
  });
}
