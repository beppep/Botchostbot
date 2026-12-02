// HTTP server for the phone app + WebSocket for live game state.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { loadCharacters } from '../characters/index.js';
import { Game, GameError } from '../engine/game.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 3000);

const characters = await loadCharacters();
const scripts = await loadScripts();

async function loadScripts() {
  const dir = path.join(root, 'scripts');
  const out = [];
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.json')).sort()) {
    const s = JSON.parse(await readFile(path.join(dir, f), 'utf8'));
    const missing = s.characters.filter((id) => !characters[id]);
    if (missing.length) console.warn(`scripts/${f}: unknown characters ${missing.join(', ')}`);
    out.push({ id: path.basename(f, '.json'), name: s.name ?? f, characters: s.characters.filter((id) => characters[id]) });
  }
  return out;
}

// ---------- rooms ----------

/** @type {Map<string, Room>} */
const rooms = new Map();

class Room {
  constructor(code) {
    this.code = code;
    this.players = []; // { id, name, token }
    this.hostId = null;
    this.game = null;
    this.sockets = new Map(); // playerId -> Set<ws>
    this.touched = Date.now();
  }
  addPlayer(name) {
    name = String(name ?? '').trim().slice(0, 20);
    if (!name) throw new GameError('Enter a name.');
    if (this.game) throw new GameError('The game has already started.');
    if (this.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) throw new GameError('That name is taken.');
    const p = { id: randomBytes(6).toString('hex'), name, token: randomBytes(16).toString('hex') };
    this.players.push(p);
    this.hostId ??= p.id;
    return p;
  }
  view(playerId) {
    const base = {
      room: this.code,
      you: playerId,
      isHost: playerId === this.hostId,
      host: this.hostId,
      lobby: this.players.map((p) => ({ id: p.id, name: p.name, online: (this.sockets.get(p.id)?.size ?? 0) > 0 })),
    };
    if (!this.game) {
      return {
        ...base,
        phase: 'lobby',
        characters: Object.values(characters).map((c) => ({ id: c.id, name: c.name, team: c.team, ability: c.ability ?? '' })),
        scripts,
      };
    }
    return { ...base, ...this.game.viewFor(playerId) };
  }
  broadcast() {
    this.touched = Date.now();
    for (const [pid, set] of this.sockets) {
      const msg = JSON.stringify({ t: 'state', view: this.view(pid) });
      for (const ws of set) if (ws.readyState === ws.OPEN) ws.send(msg);
    }
  }
  attach(pid, ws) {
    if (!this.sockets.has(pid)) this.sockets.set(pid, new Set());
    this.sockets.get(pid).add(ws);
    ws.on('close', () => {
      this.sockets.get(pid)?.delete(ws);
      this.broadcast();
    });
  }
}

function newCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code;
  do code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  while (rooms.has(code));
  return code;
}

// Forget rooms nobody has touched for 12 hours.
setInterval(() => {
  for (const [code, r] of rooms) if (Date.now() - r.touched > 12 * 3600e3) rooms.delete(code);
}, 3600e3).unref();

// ---------- message handling ----------

function handle(ws, session, msg) {
  if (msg.t === 'create' || msg.t === 'join') {
    const room = msg.t === 'create' ? new Room(newCode()) : rooms.get(String(msg.room ?? '').toUpperCase().trim());
    if (!room) throw new GameError('No room with that code.');
    const p = room.addPlayer(msg.name);
    rooms.set(room.code, room);
    Object.assign(session, { room, playerId: p.id });
    room.attach(p.id, ws);
    ws.send(JSON.stringify({ t: 'joined', room: room.code, playerId: p.id, token: p.token }));
    return room.broadcast();
  }
  if (msg.t === 'rejoin') {
    const room = rooms.get(String(msg.room ?? '').toUpperCase());
    const p = room?.players.find((x) => x.id === msg.playerId && x.token === msg.token);
    if (!p) return ws.send(JSON.stringify({ t: 'forget' }));
    Object.assign(session, { room, playerId: p.id });
    room.attach(p.id, ws);
    return room.broadcast();
  }

  const { room, playerId } = session;
  if (!room) throw new GameError('Join a room first.');
  const isHost = playerId === room.hostId;
  const hostOnly = () => {
    if (!isHost) throw new GameError('Only the host can do that.');
  };
  const g = room.game;
  const needGame = () => {
    if (!g) throw new GameError('The game has not started.');
  };

  switch (msg.t) {
    case 'move': { // host reorders seats in the lobby
      hostOnly();
      if (g) throw new GameError('Seats are fixed once the game starts.');
      const i = room.players.findIndex((p) => p.id === msg.playerId);
      const j = i + (msg.dir < 0 ? -1 : 1);
      if (i < 0 || j < 0 || j >= room.players.length) return;
      [room.players[i], room.players[j]] = [room.players[j], room.players[i]];
      break;
    }
    case 'kick': {
      hostOnly();
      if (g) throw new GameError('Cannot remove players during a game.');
      room.players = room.players.filter((p) => p.id !== msg.playerId);
      for (const ws2 of room.sockets.get(msg.playerId) ?? []) ws2.send(JSON.stringify({ t: 'forget' }));
      room.sockets.delete(msg.playerId);
      break;
    }
    case 'start': {
      hostOnly();
      if (g) throw new GameError('Already started.');
      const script = (msg.script ?? []).filter((id) => characters[id]);
      if (!script.length) throw new GameError('Pick some characters.');
      const game = new Game({ players: room.players, characters, script });
      game.start(); // throws if the script cannot fill the teams
      room.game = game;
      break;
    }
    case 'newGame':
      hostOnly();
      room.game = null;
      break;
    case 'ack': needGame(); g.ack(playerId); break;
    case 'answer': needGame(); g.answer(playerId, msg.choice); break;
    case 'nominate': needGame(); g.nominate(playerId, msg.target); break;
    case 'vote': needGame(); g.vote(playerId, !!msg.yes); break;
    case 'closeVote': hostOnly(); needGame(); g.closeVote(); break;
    case 'endDay': hostOnly(); needGame(); g.endDay(); break;
    case 'dayAbility': needGame(); g.useDayAbility(playerId, msg.character, msg.choice); break;
    case 'bluff': needGame(); g.setBluff(playerId, msg.character || null, msg.backup !== false); break;
    default: throw new GameError(`Unknown message ${msg.t}`);
  }
  room.broadcast();
}

// ---------- HTTP ----------

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = path.normalize(url.pathname === '/' ? '/index.html' : url.pathname);
  const full = path.join(root, 'public', file);
  if (!full.startsWith(path.join(root, 'public'))) return res.writeHead(403).end();
  try {
    const body = await readFile(full);
    res.writeHead(200, { 'content-type': MIME[path.extname(full)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  const session = {};
  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    try {
      handle(ws, session, msg);
    } catch (e) {
      if (!(e instanceof GameError)) console.error(e);
      ws.send(JSON.stringify({ t: 'error', message: e.message }));
      session.room?.broadcast();
    }
  });
});

server.listen(PORT, () => {
  console.log(`botchostbot running on http://localhost:${PORT}`);
  console.log(`Loaded ${Object.keys(characters).length} characters, ${scripts.length} script(s).`);
});
