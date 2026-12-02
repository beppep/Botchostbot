// Phone-to-phone networking. The host's phone is the server.
//  - Normally: WebRTC via PeerJS (its free public server only introduces the phones to each other).
//  - With ?local in the URL: BroadcastChannel, so several tabs in one browser can play (for testing).
// A "conn" everywhere is: { send(obj), onMessage(fn), onClose(fn) }.

const PREFIX = 'botchostbot-v1-';
export const isLocal = new URLSearchParams(location.search).has('local');

function wrapPeerConn(c) {
  return {
    send: (obj) => { if (c.open) c.send(JSON.stringify(obj)); },
    onMessage: (fn) => c.on('data', (d) => { try { fn(JSON.parse(d)); } catch (e) { console.error(e); } }),
    onClose: (fn) => { c.on('close', fn); c.on('error', fn); },
    close: () => c.close(),
  };
}

/**
 * Become the server for room `code`.
 * Resolves once online; rejects with 'taken' if the code is in use (only when `fresh`).
 */
export function startHost(code, onConnection, onStatus = () => {}, { fresh = true } = {}) {
  if (isLocal) return startLocalHost(code, onConnection, onStatus);
  return new Promise((resolve, reject) => {
    let peer;
    let first = true;
    const start = () => {
      peer = new window.Peer(PREFIX + code, { debug: 1 });
      peer.on('open', () => {
        onStatus('online');
        if (first) { first = false; resolve({ close: () => peer.destroy() }); }
      });
      peer.on('connection', (c) => c.on('open', () => onConnection(wrapPeerConn(c))));
      peer.on('disconnected', () => {
        onStatus('reconnecting');
        setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 1500);
      });
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id') {
          if (fresh && first) { peer.destroy(); return reject(new Error('taken')); }
          // Our old registration hasn't expired yet (e.g. after a reload): try again shortly.
          onStatus('reconnecting');
          peer.destroy();
          setTimeout(start, 3000);
        } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
          onStatus('reconnecting');
        } else {
          console.warn('peer error', err.type, err);
        }
      });
    };
    start();
  });
}

/** Connect to the host of room `code`. Resolves with a conn, rejects if the room can't be reached. */
export function joinHost(code, timeoutMs = 12000) {
  if (isLocal) return joinLocalHost(code);
  return new Promise((resolve, reject) => {
    const peer = new window.Peer({ debug: 1 });
    const fail = (why) => { peer.destroy(); reject(new Error(why)); };
    const timer = setTimeout(() => fail('Could not reach the room. Is the host\'s app open?'), timeoutMs);
    peer.on('error', (err) => {
      clearTimeout(timer);
      fail(err.type === 'peer-unavailable' ? 'No room with that code (or the host\'s app is closed).' : `Connection problem (${err.type}).`);
    });
    peer.on('open', () => {
      const c = peer.connect(PREFIX + code, { reliable: true });
      c.on('open', () => {
        clearTimeout(timer);
        const conn = wrapPeerConn(c);
        const close = conn.close;
        conn.close = () => { close(); peer.destroy(); };
        resolve(conn);
      });
    });
  });
}

// ---------- local test transport ----------

function startLocalHost(code, onConnection, onStatus) {
  const ch = new BroadcastChannel(PREFIX + code);
  const conns = new Map();
  ch.onmessage = ({ data: m }) => {
    if (m.to !== 'host') return;
    if (m.kind === 'hello') {
      let onMsg = () => {};
      let onClose = () => {};
      conns.set(m.from, { msg: (x) => onMsg(x), close: () => onClose() });
      ch.postMessage({ to: m.from, kind: 'welcome' });
      onConnection({
        send: (obj) => ch.postMessage({ to: m.from, kind: 'data', payload: obj }),
        onMessage: (fn) => { onMsg = fn; },
        onClose: (fn) => { onClose = fn; },
      });
    } else if (m.kind === 'data') {
      if (conns.has(m.from)) conns.get(m.from).msg(m.payload);
      else ch.postMessage({ to: m.from, kind: 'reset' }); // e.g. the host reloaded: ask them to reconnect
    }
    else if (m.kind === 'bye') { conns.get(m.from)?.close(); conns.delete(m.from); }
  };
  ch.postMessage({ to: '*', kind: 'reset' });
  onStatus('online');
  return Promise.resolve({ close: () => ch.close() });
}

function joinLocalHost(code) {
  return new Promise((resolve, reject) => {
    const ch = new BroadcastChannel(PREFIX + code);
    const me = Math.random().toString(36).slice(2);
    let onMsg = () => {};
    let onClose = () => {};
    let open = false;
    const timer = setTimeout(() => { ch.close(); reject(new Error('No room with that code (local test mode).')); }, 1500);
    ch.onmessage = ({ data: m }) => {
      if (m.to !== me && m.to !== '*') return;
      if (m.kind === 'reset') {
        if (open) { open = false; ch.close(); onClose(); }
      } else if (m.kind === 'welcome') {
        clearTimeout(timer);
        open = true;
        addEventListener('pagehide', () => ch.postMessage({ to: 'host', from: me, kind: 'bye' }));
        resolve({
          send: (obj) => ch.postMessage({ to: 'host', from: me, kind: 'data', payload: obj }),
          onMessage: (fn) => { onMsg = fn; },
          onClose: (fn) => { onClose = fn; },
          close: () => { open = false; ch.postMessage({ to: 'host', from: me, kind: 'bye' }); ch.close(); },
        });
      } else if (m.kind === 'data') onMsg(m.payload);
    };
    ch.postMessage({ to: 'host', from: me, kind: 'hello' });
  });
}
