import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { networkInterfaces } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const rooms = new Map();
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
};
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

function localAddresses() {
  return Object.values(networkInterfaces()).flat()
    .filter((address) => address.family === 'IPv4' && !address.internal)
    .map((address) => address.address);
}

function send(res, status, data) {
  res.writeHead(status, { ...headers, 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

async function read(req, limit) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > limit) throw new Error('Mensagem grande demais.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function notify(client, event, payload) {
  if (!client) return;
  if (event === 'frame') client.events = client.events.filter(item => item.event !== 'frame');
  client.events.push({ event, payload });
  if (client.events.length > 64) client.events.shift();
  client.flush?.();
}

function createClient() {
  return { token: randomBytes(24).toString('hex'), events: [], flush: null, lastSeen: Date.now(), connected: false };
}

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/coop/status') {
    return send(res, 200, { service: 'jogao-coop' });
  }
  if (req.method === 'POST' && url.pathname === '/coop/create') {
    let code;
    do { code = randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(code));
    const host = createClient();
    rooms.set(code, { host, guest: null, active: false });
    const onLoopback = /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(req.headers.host || '');
    const lan = onLoopback ? localAddresses()[0] : null;
    const inviteOrigin = lan ? `http://${lan}:${server.address().port}` : null;
    return send(res, 201, { code, token: host.token, inviteOrigin });
  }
  const code = url.searchParams.get('code')?.toUpperCase();
  const room = rooms.get(code);
  if (!room) return send(res, 404, { error: 'Sala não encontrada neste servidor. Abra o link de convite do anfitrião.' });
  if (req.method === 'POST' && url.pathname === '/coop/join') {
    if (room.guest || room.active) return send(res, 409, { error: 'A sala está cheia ou em combate.' });
    const { hero } = JSON.parse((await read(req, 1024)).toString());
    if (!['ignis', 'kael', 'theron', 'bram', 'assassino'].includes(hero)) return send(res, 400, { error: 'Escolha um herói.' });
    room.guest = { ...createClient(), hero };
    return send(res, 200, { code, token: room.guest.token });
  }
  const token = url.searchParams.get('token') || req.headers['x-room-token'];
  const isHost = token && room.host.token === token;
  const client = isHost ? room.host : room.guest?.token === token ? room.guest : null;
  if (!client) return send(res, 403, { error: 'Acesso à sala recusado.' });
  if (req.method === 'GET' && url.pathname === '/coop/events') {
    client.lastSeen = Date.now();
    client.flush?.();
    if (!client.connected) {
      client.connected = true;
      notify(room.host, 'guest', room.guest?.connected ? { hero: room.guest.hero } : null);
      if (!isHost) notify(client, 'stage', room.active);
    }
    const flush = () => {
      clearTimeout(timeout);
      if (client.flush === flush) client.flush = null;
      if (!res.destroyed) send(res, 200, client.events.splice(0));
    };
    const timeout = setTimeout(flush, 8000);
    client.flush = flush;
    res.on('close', () => {
      clearTimeout(timeout);
      if (client.flush === flush) client.flush = null;
    });
    if (client.events.length) flush();
    return;
  }
  if (req.method !== 'POST') return send(res, 405, {});
  if (url.pathname === '/coop/leave') {
    if (isHost) {
      notify(room.guest, 'closed', 'O anfitrião encerrou a sala.');
      rooms.delete(code);
    } else {
      room.guest = null;
      notify(room.host, 'guest', null);
    }
    client.flush?.();
    return send(res, 200, {});
  }
  if (isHost && url.pathname === '/coop/frame') {
    const frame = await read(req, 110000);
    if (frame[0] !== 255 || frame[1] !== 216) return send(res, 400, {});
    notify(room.guest, 'frame', frame.toString('base64'));
  } else if (isHost && url.pathname === '/coop/stage') {
    const { active } = JSON.parse((await read(req, 1024)).toString());
    room.active = active === true;
    notify(room.guest, 'stage', room.active);
  } else if (!isHost && url.pathname === '/coop/input' && room.active && room.guest?.connected) {
    const data = JSON.parse((await read(req, 1024)).toString());
    const keys = ['left', 'right', 'sprint', 'attack', 'special', 'ultimatePressed', 'interactPressed'];
    const input = Object.fromEntries(keys.map(key => [key, data[key] === true]));
    input.escapeClicks = Math.max(0, Math.min(12, Math.floor(Number(data.escapeClicks) || 0)));
    notify(room.host, 'input', input);
  } else return send(res, 403, {});
  send(res, 200, {});
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/coop/')) return await api(req, res, url);
    const pathname = decodeURIComponent(url.pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, {});
    if (pathname !== '/' && pathname !== '/index.html' && !pathname.startsWith('/src/')) return send(res, 404, {});
    const file = resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    const sourceRoot = resolve(root, 'src') + sep;
    if (file !== resolve(root, 'index.html') && !file.startsWith(sourceRoot)) return send(res, 404, {});
    const info = await stat(file).catch(() => null);
    if (!info?.isFile() || !types[extname(file)]) return send(res, 404, {});
    res.writeHead(200, { ...headers, 'Content-Type': types[extname(file)], 'Content-Length': info.size });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch {
    if (!res.headersSent) send(res, 400, { error: 'Não foi possível concluir a operação.' });
    else res.end();
  }
});

setInterval(() => {
  const expired = Date.now() - 26000;
  for (const [code, room] of rooms) {
    if (room.host.lastSeen < expired) {
      notify(room.guest, 'closed', 'O anfitrião saiu da sala.');
      rooms.delete(code);
    } else if (room.guest && room.guest.lastSeen < expired) {
      room.guest = null;
      notify(room.host, 'guest', null);
    }
  }
}, 5000).unref();

const port = Number(process.env.PORT || 8080);
const openBrowser = process.argv.includes('--open');

function openLocalPage(address) {
  if (!openBrowser || process.platform !== 'win32') return;
  const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', address], { windowsHide: true, stdio: 'ignore' });
  browser.on('error', () => console.log(`Abra o jogo no navegador: ${address}`));
  browser.unref();
}

server.on('listening', () => {
  const actualPort = server.address().port;
  const address = `http://127.0.0.1:${actualPort}`;
  console.log(`Jogão cooperativo: ${address}`);
  for (const address of localAddresses()) console.log(`Na rede: http://${address}:${actualPort}`);
  openLocalPage(address);
});

server.on('error', async (error) => {
  if (error.code !== 'EADDRINUSE' || !port) {
    console.error('Não foi possível iniciar o servidor:', error.message);
    process.exitCode = 1;
    return;
  }
  const address = `http://127.0.0.1:${port}`;
  try {
    const response = await fetch(address + '/coop/status', { signal: AbortSignal.timeout(1500) });
    if (response.ok && (await response.json()).service === 'jogao-coop') {
      console.log(`O servidor já está aberto: ${address}`);
      openLocalPage(address);
      return;
    }
  } catch { /* A porta pertence a outro serviço. */ }
  console.log(`A porta ${port} está em uso. Escolhendo outra porta para o Jogão.`);
  server.listen(0, '0.0.0.0');
});

server.listen(port, '0.0.0.0');
