// The online settings file (public/net.json) and its loader. Installed apps read the website's
// copy for as long as they live, so a mistake in it must never stop online play: anything
// malformed is skipped and the bundled values stand in (SPEC 11.5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BUNDLED_BROKER, BUNDLED_NET, NET_READ_TIMEOUT_MS, loadNetSettings, makeNetSettingsLoader, netFileUrl, parseNetSettings,
} from '../public/js/net/net-settings.js';
import { RELAY_ICE_SERVERS } from '../public/js/net/relays.js';
import { peerOptions } from '../public/js/net/transport-p2p.js';

const clone = (v) => JSON.parse(JSON.stringify(v));
const shipped = () => JSON.parse(readFileSync(new URL('../public/net.json', import.meta.url), 'utf8'));

// A broker and relays that differ from the bundled ones in every field but `secure`, which must be true.
const OTHER = Object.freeze({
  broker: { host: 'broker.example.org', port: 9000, path: '/meet/', secure: true, key: 'fort' },
  relays: [
    { urls: ['turns:relay.example.org:5349', 'turn:relay.example.org:3478?transport=udp'], username: 'kid', credential: 's3cret' },
    { urls: ['stun:[2001:db8::1]:3478'] },
  ],
});
const TURN = OTHER.relays[0];

// Answers one call each, in order. A function answer is called with fetch's init.
function fakeFetch(answers) {
  const calls = [];
  const fn = (url, init) => {
    calls.push({ url, init });
    const answer = answers.shift();
    return typeof answer === 'function' ? answer(init) : answer;
  };
  return { fn, calls };
}
const ok = (data) => () => Promise.resolve({ ok: true, status: 200, json: async () => data });
const status = (code) => () => Promise.resolve({ ok: false, status: code, json: async () => ({}) });

test('the shipped net.json is whole and holds the same values as the bundled fallback', () => {
  const { settings, ignored } = parseNetSettings(shipped());
  assert.deepEqual(ignored, []);
  // Change the file, relays.js and BUNDLED_BROKER together: a build that can't read the file
  // should still land on the services the file names.
  assert.deepEqual(settings, BUNDLED_NET);
  assert.equal(BUNDLED_NET.relays, RELAY_ICE_SERVERS);
});

test('a valid file replaces both parts, with copies of only the fields this build knows', () => {
  const data = { ...clone(OTHER), about: 'notes for whoever edits it', stun: ['stun:stun.example.org'] };
  data.broker.pingInterval = 3000;
  data.relays[0].credentialType = 'oauth';
  const { settings, ignored } = parseNetSettings(data);
  assert.deepEqual(ignored, []);
  assert.deepEqual(settings, OTHER);
  assert.ok(Object.isFrozen(settings.broker) && Object.isFrozen(settings.relays) && Object.isFrozen(settings.relays[0].urls));
  data.broker.port = 1;
  data.relays[0].urls.push('turn:late.example.org');
  assert.deepEqual(settings, OTHER, 'later changes to the parsed JSON reach nothing');
});

test('a broker is taken whole or not at all', () => {
  const bad = {
    'not an object': 'wss://broker.example.org',
    'a list': [OTHER.broker],
    null: null,
    'no host': { ...OTHER.broker, host: undefined },
    'host "/", which PeerJS reads as the page\'s own host': { ...OTHER.broker, host: '/' },
    'a host with a scheme': { ...OTHER.broker, host: 'https://broker.example.org' },
    'a host with a port': { ...OTHER.broker, host: 'broker.example.org:9000' },
    'a host with a path': { ...OTHER.broker, host: 'broker.example.org/meet' },
    'a host with an empty label': { ...OTHER.broker, host: 'broker..example.org' },
    'a host with a space': { ...OTHER.broker, host: 'broker example.org' },
    'a port as text': { ...OTHER.broker, port: '9000' },
    'port 0': { ...OTHER.broker, port: 0 },
    'a port above 65535': { ...OTHER.broker, port: 70000 },
    'a fractional port': { ...OTHER.broker, port: 443.5 },
    'a port the browsers block': { ...OTHER.broker, port: 6000 },
    'a path without its leading slash': { ...OTHER.broker, path: 'meet/' },
    'a path with a query': { ...OTHER.broker, path: '/meet?x=1' },
    'secure as text': { ...OTHER.broker, secure: 'true' },
    'no secure': { ...OTHER.broker, secure: undefined },
    'secure false, which the https site and the app refuse': { ...OTHER.broker, secure: false },
    'an empty key': { ...OTHER.broker, key: '' },
    'a key with a space': { ...OTHER.broker, key: 'fort key' },
    'a key that is not text': { ...OTHER.broker, key: 7 },
  };
  for (const [why, broker] of Object.entries(bad)) {
    const { settings, ignored } = parseNetSettings({ broker, relays: clone(OTHER.relays) });
    assert.equal(settings.broker, BUNDLED_BROKER, why);
    assert.deepEqual(ignored, ['broker'], why);
    assert.deepEqual(settings.relays, OTHER.relays, `${why}: the relays still come from the file`);
  }
});

test('the relay list is taken whole or not at all', () => {
  const bad = {
    'not a list': TURN,
    'more than 8 entries': Array(9).fill(TURN),
    'an entry that is not an object': [TURN, 'turn:relay.example.org'],
    'urls as one string': [{ ...TURN, urls: 'turn:relay.example.org:3478' }],
    'no urls': [{ username: 'kid', credential: 's3cret' }],
    'empty urls': [{ ...TURN, urls: [] }],
    'more than 8 urls': [{ ...TURN, urls: Array(9).fill('turn:relay.example.org') }],
    'a url that is not text': [{ ...TURN, urls: [3478] }],
    'an https url': [{ ...TURN, urls: ['https://relay.example.org'] }],
    'an uppercase scheme': [{ ...TURN, urls: ['TURN:relay.example.org:3478'] }],
    'a host with a space': [{ ...TURN, urls: ['turn:relay example.org'] }],
    'a port above 65535': [{ ...TURN, urls: ['turn:relay.example.org:70000'] }],
    'a port the browsers block': [{ ...TURN, urls: ['turn:relay.example.org:6666'] }],
    'an unknown transport': [{ ...TURN, urls: ['turn:relay.example.org:3478?transport=sctp'] }],
    'a transport on a STUN url': [{ urls: ['stun:relay.example.org:3478?transport=udp'] }],
    'a stuns url, which Safari before iOS 18.4 refuses': [{ urls: ['stuns:relay.example.org:5349'] }],
    'a credential over 509 bytes': [{ ...TURN, credential: 'c'.repeat(510) }],
    'a username over 509 bytes in 255 characters': [{ ...TURN, username: '\u00e9'.repeat(255) }],
    'TURN without a username': [{ urls: TURN.urls, credential: 's3cret' }],
    'TURN without a credential': [{ urls: TURN.urls, username: 'kid' }],
    'an empty credential': [{ ...TURN, credential: '' }],
    'a credential that is not text': [{ ...TURN, credential: 1234 }],
    'STUN with a username that is not text': [{ urls: ['stun:relay.example.org'], username: 7 }],
    'one good entry and one bad': [TURN, { urls: ['turn:relay.example.org'] }],
  };
  for (const [why, relays] of Object.entries(bad)) {
    const { settings, ignored } = parseNetSettings({ broker: clone(OTHER.broker), relays });
    assert.equal(settings.relays, BUNDLED_NET.relays, why);
    assert.deepEqual(ignored, ['relays'], why);
    assert.deepEqual(settings.broker, OTHER.broker, `${why}: the broker still comes from the file`);
  }
});

test('a TURN username and credential may take up to 509 bytes', () => {
  const relays = [{ ...TURN, username: '\u00e9'.repeat(254) + 'u', credential: 'c'.repeat(509) }];
  const { settings, ignored } = parseNetSettings({ broker: clone(OTHER.broker), relays });
  assert.deepEqual(ignored, []);
  assert.deepEqual(settings.relays, relays);
});

test('an empty relay list means direct connections only', () => {
  const { settings, ignored } = parseNetSettings({ broker: clone(OTHER.broker), relays: [] });
  assert.deepEqual(ignored, []);
  assert.deepEqual(settings.relays, []);
});

test('a missing part comes from the bundle without a complaint, and so does anything but an object', () => {
  assert.deepEqual(parseNetSettings({}), { settings: BUNDLED_NET, ignored: [] });
  const { settings, ignored } = parseNetSettings({ relays: [] });
  assert.equal(settings.broker, BUNDLED_BROKER);
  assert.deepEqual(settings.relays, []);
  assert.deepEqual(ignored, []);
  for (const data of [null, undefined, [], 'net.json', 7]) {
    assert.deepEqual(parseNetSettings(data), { settings: BUNDLED_NET, ignored: [] }, String(data));
  }
});

test('the app reads the website\'s file, and the website its own', () => {
  assert.equal(netFileUrl(true), 'https://goldenmaus.github.io/fort-flurry/net.json');
  // Resolved from the module, so public/js/net/ finds public/net.json from any page.
  assert.equal(netFileUrl(false), new URL('../public/net.json', import.meta.url).href);
});

test('a good read is kept for the launch, and calls that overlap share it', async () => {
  const { fn, calls } = fakeFetch([ok(clone(OTHER))]);
  const load = makeNetSettingsLoader({ url: 'https://site.example/net.json', fetchFn: fn });
  const [a, b] = await Promise.all([load(), load()]);
  assert.equal(calls.length, 1);
  assert.equal(a, b);
  assert.deepEqual(a, OTHER);
  assert.equal(calls[0].url, 'https://site.example/net.json');
  assert.equal(calls[0].init.cache, 'no-store');
  // A redirect fails the read, so the file can't be handed to another host.
  assert.equal(calls[0].init.redirect, 'error');
  assert.ok(calls[0].init.signal instanceof AbortSignal);
  assert.equal(await load(), a);
  assert.equal(calls.length, 1, 'no second read once one worked');
});

test('a kept read is dropped by forget(), so the next call reads the file again', async () => {
  const moved = { ...clone(OTHER), broker: { ...OTHER.broker, host: 'new-broker.example.org' } };
  const { fn, calls } = fakeFetch([ok(clone(OTHER)), ok(moved)]);
  const load = makeNetSettingsLoader({ url: 'net.json', fetchFn: fn });
  assert.deepEqual(await load(), OTHER);
  load.forget();
  assert.deepEqual(await load(), moved);
  assert.equal(calls.length, 2);
  await load();
  assert.equal(calls.length, 2, 'the new read is kept in turn');
});

test('the game\'s own loader reads the website\'s file through fetch, keeps it, and reads again after forget()', async (t) => {
  // test/transport-p2p.test.mjs checks that the transports call forget() when they should.
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => ({ ok: true, status: 200, json: async () => clone(OTHER) }));
  loadNetSettings.forget();
  assert.deepEqual(await loadNetSettings(), OTHER);
  assert.deepEqual(await loadNetSettings(), OTHER);
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.equal(fetchMock.mock.calls[0].arguments[0], netFileUrl(false));
  loadNetSettings.forget();
  await loadNetSettings();
  assert.equal(fetchMock.mock.callCount(), 2);
});

test('a failed read gives the bundled values, and the next call reads again', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const { fn, calls } = fakeFetch([
    () => Promise.reject(new TypeError('Failed to fetch')),
    () => { throw new TypeError('Failed to fetch'); },
    status(404),
    status(503),
    () => Promise.resolve({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token <'); } }),
    // Safari rejects bad JSON with a DOMException named SyntaxError, not a JavaScript SyntaxError.
    () => Promise.resolve({
      ok: true, status: 200, json: async () => { throw new DOMException('The string did not match the expected pattern.', 'SyntaxError'); },
    }),
    ok([clone(OTHER)]),
    // A connection that drops while the body arrives is not the file's fault.
    () => Promise.resolve({ ok: true, status: 200, json: async () => { throw new TypeError('Load failed'); } }),
    ok(clone(OTHER)),
  ]);
  const load = makeNetSettingsLoader({ url: 'net.json', fetchFn: fn });
  for (let i = 1; i <= 8; i += 1) assert.equal(await load(), BUNDLED_NET, `read ${i}`);
  assert.deepEqual(await load(), OTHER);
  assert.equal(calls.length, 9);
  await load();
  assert.equal(calls.length, 9);
  // Being offline or an HTTP error is quiet; a file that arrives but isn't a JSON object says so.
  assert.deepEqual(warn.mock.calls.map((c) => c.arguments[0]), [
    'net.json: not a JSON object; this build\'s own values stand in',
    'net.json: not a JSON object; this build\'s own values stand in',
    'net.json: not a JSON object; this build\'s own values stand in',
  ]);
});

test('a read that hangs gives up after the timeout, even one that ignores the abort', async () => {
  assert.equal(NET_READ_TIMEOUT_MS, 3000);
  const hangs = {
    'no answer, aborted the way fetch is': (init) => new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('The operation was aborted.', 'AbortError')));
    }),
    'no answer, abort ignored': () => new Promise(() => {}),
    'a body that never ends': () => Promise.resolve({ ok: true, status: 200, json: () => new Promise(() => {}) }),
  };
  for (const [why, answer] of Object.entries(hangs)) {
    const { fn, calls } = fakeFetch([answer]);
    const load = makeNetSettingsLoader({ url: 'net.json', fetchFn: fn, timeoutMs: 40 });
    const t0 = performance.now();
    assert.equal(await load(), BUNDLED_NET, why);
    const took = performance.now() - t0;
    assert.ok(took >= 35 && took < 1000, `${why}: took ${Math.round(took)} ms`);
    assert.equal(calls[0].init.signal.aborted, true, why);
  }
});

test('a malformed part is reported once on the console; a missing one is not', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const { fn } = fakeFetch([ok({ broker: { host: 'broker.example.org' }, relays: [] })]);
  const load = makeNetSettingsLoader({ url: 'net.json', fetchFn: fn });
  const settings = await load();
  assert.equal(settings.broker, BUNDLED_BROKER);
  assert.deepEqual(settings.relays, []);
  await load();
  assert.equal(warn.mock.callCount(), 1);
  assert.match(warn.mock.calls[0].arguments[0], /^net\.json: malformed "broker" ignored/);
  const quiet = fakeFetch([ok({ relays: [] })]);
  await makeNetSettingsLoader({ url: 'net.json', fetchFn: quiet.fn })();
  assert.equal(warn.mock.callCount(), 1);
});

test('PeerJS gets the broker and relays from the settings, after the STUN servers', () => {
  // PeerJS 1.5.5's defaultConfig: a STUN server, and a TURN relay whose hosts no longer resolve.
  const util = {
    defaultConfig: Object.freeze({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
      ],
      sdpSemantics: 'unified-plan',
    }),
  };
  const { settings } = parseNetSettings(clone(OTHER));
  const opts = peerOptions(util, settings);
  const { host, port, path, secure, key } = opts;
  assert.deepEqual({ host, port, path, secure, key }, OTHER.broker);
  assert.equal(opts.debug, 0);
  assert.equal(opts.config.sdpSemantics, 'unified-plan');
  assert.deepEqual(opts.config.iceServers, [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    ...OTHER.relays,
  ]);
  // The bundled values go in the same way. The first test holds them equal to net.json, so a service
  // swap changes the file and the bundled values together, never this test.
  const bundled = peerOptions(util, BUNDLED_NET);
  const b = BUNDLED_BROKER;
  assert.deepEqual([bundled.host, bundled.port, bundled.path, bundled.secure, bundled.key], [b.host, b.port, b.path, b.secure, b.key]);
  assert.deepEqual(bundled.config.iceServers.slice(2), [...RELAY_ICE_SERVERS]);
});
