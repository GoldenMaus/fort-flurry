// How the P2P transports use the online settings (SPEC 11.5): a Host or Join that fails makes the
// next try read net.json again, one that works or is cancelled keeps the read, and a rejoin during
// a match goes back to the broker its room was found on. A stand-in plays PeerJS, and a stub of
// fetch serves a net.json that each test can change.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { ERR } from '../public/shared/schema.js';
import { BUNDLED_BROKER, loadNetSettings } from '../public/js/net/net-settings.js';
import { P2PClientTransport, P2PHostTransport, setPeerLibOverride } from '../public/js/net/transport-p2p.js';
import { joinConnect } from '../public/js/net/hosting.js';

// A host's close() unhooks its pagehide listener; nothing else here touches the page.
globalThis.window ??= { addEventListener() {}, removeEventListener() {} };

// What a Peer meets at each broker host: 'up' opens and finds every room, 'down' fails the way
// PeerJS does when it can't reach the broker, 'taken' says every room code is in use, and
// 'silent' never answers.
const brokers = new Map();
const made = [];

class Emitter {
  constructor() {
    this.handlers = new Map();
  }

  on(event, fn) {
    this._add(event, fn, false);
    return this;
  }

  once(event, fn) {
    this._add(event, fn, true);
    return this;
  }

  _add(event, fn, once) {
    if (!this.handlers.has(event)) this.handlers.set(event, []);
    this.handlers.get(event).push({ fn, once });
  }

  emit(event, ...args) {
    const list = this.handlers.get(event) ?? [];
    for (const entry of [...list]) {
      if (entry.once) list.splice(list.indexOf(entry), 1);
      entry.fn(...args);
    }
  }
}

class FakeConn extends Emitter {
  constructor() {
    super();
    this.open = false;
  }

  send() {}

  close() {
    this.open = false;
  }
}

class FakePeer extends Emitter {
  constructor(idOrOptions, options) {
    super();
    this.id = typeof idOrOptions === 'string' ? idOrOptions : 'joiner';
    this.options = typeof idOrOptions === 'string' ? options : idOrOptions;
    this.destroyed = false;
    made.push(this);
    const broker = brokers.get(this.options.host) ?? 'down';
    setImmediate(() => {
      if (this.destroyed) return;
      if (broker === 'up') this.emit('open', this.id);
      else if (broker === 'down') this.emit('error', { type: 'network', message: 'Lost connection to server.' });
      else if (broker === 'taken') this.emit('error', { type: 'unavailable-id', message: `ID "${this.id}" is taken` });
    });
  }

  connect() {
    const conn = new FakeConn();
    setImmediate(() => {
      conn.open = true;
      conn.emit('open');
    });
    return conn;
  }

  destroy() {
    this.destroyed = true;
  }
}

setPeerLibOverride({ Peer: FakePeer, util: { defaultConfig: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } } });

// `offline` makes a read fail; `hold`, a promise, keeps the answer back until it settles.
const site = { file: null, reads: 0, offline: false, hold: null };
globalThis.fetch = async () => {
  site.reads += 1;
  await site.hold;
  if (site.offline) throw new TypeError('Failed to fetch');
  return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(site.file)) };
};
const naming = (host) => ({
  broker: { host, port: 443, path: '/', secure: true, key: 'peerjs' },
  relays: [{ urls: ['turn:relay.example.org:3478'], username: 'kid', credential: 's3cret' }],
});
const brokersUsed = () => made.map((peer) => peer.options.host);

async function until(check) {
  for (let i = 0; i < 200 && !check(); i += 1) await new Promise((done) => setImmediate(done));
  assert.ok(check(), 'timed out waiting');
}

beforeEach(() => {
  loadNetSettings.forget();
  brokers.clear();
  made.length = 0;
  site.reads = 0;
  site.offline = false;
  site.hold = null;
});

test('a Join that fails makes the next Join read net.json again', async () => {
  site.file = naming('old.example.org');
  brokers.set('old.example.org', 'down');
  await assert.rejects(new P2PClientTransport('BCDF').connect(), { code: ERR.NET });
  // Meanwhile the website moved to a broker that works.
  site.file = naming('new.example.org');
  brokers.set('new.example.org', 'up');
  const joiner = new P2PClientTransport('BCDF');
  await joiner.connect();
  joiner.close();
  assert.equal(site.reads, 2);
  assert.deepEqual(brokersUsed(), ['old.example.org', 'new.example.org']);
});

test('a Join that works keeps the read for the next one', async () => {
  site.file = naming('old.example.org');
  brokers.set('old.example.org', 'up');
  const first = new P2PClientTransport('BCDF');
  await first.connect();
  first.close();
  site.file = naming('new.example.org');
  brokers.set('new.example.org', 'up');
  const second = new P2PClientTransport('BCDF');
  await second.connect();
  second.close();
  assert.equal(site.reads, 1);
  assert.deepEqual(brokersUsed(), ['old.example.org', 'old.example.org']);
});

test('a Join cancelled while net.json is still on its way keeps the read', async () => {
  site.file = naming('old.example.org');
  brokers.set('old.example.org', 'up');
  let answer;
  site.hold = new Promise((resolve) => {
    answer = resolve;
  });
  const joiner = new P2PClientTransport('BCDF');
  const joining = joiner.connect();
  joiner.close();
  answer();
  await assert.rejects(joining, { msg: 'Closed' });
  assert.equal(made.length, 0, 'no Peer was made');
  await loadNetSettings();
  assert.equal(site.reads, 1);
});

test('a cancelled Join keeps the read', async () => {
  site.file = naming('slow.example.org');
  brokers.set('slow.example.org', 'silent');
  const joiner = new P2PClientTransport('BCDF');
  const joining = joiner.connect();
  await until(() => made.length === 1);
  joiner.close();
  await assert.rejects(joining, { msg: 'Closed' });
  await loadNetSettings();
  assert.equal(site.reads, 1);
});

test('a rejoin goes back to the broker its room was found on, and its failures keep the read', async () => {
  site.file = naming('room.example.org');
  brokers.set('room.example.org', 'up');
  const dial = joinConnect('p2p', 'bcdf');
  const first = dial(undefined); // Session's first dial passes no room code; a rejoin passes it back
  await first.connect();
  // net.json moves to another broker that also answers, while the room plays on where it was made.
  site.file = naming('other.example.org');
  brokers.set('other.example.org', 'up');
  first.close();
  // The joiner's network blips, so the first rejoin can't reach the broker at all.
  brokers.set('room.example.org', 'down');
  await assert.rejects(dial('BCDF').connect(), { code: ERR.NET });
  brokers.set('room.example.org', 'up');
  const back = dial('BCDF');
  await back.connect();
  back.close();
  assert.deepEqual(brokersUsed(), ['room.example.org', 'room.example.org', 'room.example.org']);
  assert.equal(site.reads, 1, 'a rejoin never reads net.json');
  await loadNetSettings();
  assert.equal(site.reads, 1, 'and its failure left the kept read alone');
});

test('a rejoin goes back to this build\'s own broker when the Join couldn\'t read net.json', async () => {
  // The read fails, so the room is found on the bundled broker...
  site.offline = true;
  brokers.set(BUNDLED_BROKER.host, 'up');
  const dial = joinConnect('p2p', 'bcdf');
  const first = dial(undefined);
  await first.connect();
  first.close();
  // ...and by the time the link drops, net.json reads fine and names another broker that answers.
  site.offline = false;
  site.file = naming('other.example.org');
  brokers.set('other.example.org', 'up');
  const back = dial('BCDF');
  await back.connect();
  back.close();
  assert.deepEqual(brokersUsed(), [BUNDLED_BROKER.host, BUNDLED_BROKER.host]);
  assert.equal(site.reads, 1, 'a rejoin never reads net.json');
});

test('a Host that can\'t reach its broker, or finds no free room code, makes the next try read net.json again', async () => {
  site.file = naming('old.example.org');
  brokers.set('old.example.org', 'down');
  await assert.rejects(new P2PHostTransport().connect(), { code: ERR.NET });
  brokers.set('old.example.org', 'taken');
  await assert.rejects(new P2PHostTransport().connect(), { code: ERR.NET, msg: 'Could not find a free room code' });
  assert.equal(site.reads, 2);
  await loadNetSettings();
  assert.equal(site.reads, 3);
});

test('a cancelled Host keeps the read', async () => {
  site.file = naming('slow.example.org');
  brokers.set('slow.example.org', 'silent');
  const host = new P2PHostTransport();
  const hosting = host.connect();
  await until(() => made.length === 1);
  host.close();
  await assert.rejects(hosting, { msg: 'Closed' });
  await loadNetSettings();
  assert.equal(site.reads, 1);
});
