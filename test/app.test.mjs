// What lets the iOS app and the website keep playing together across versions, and the app-only
// switches that must stay off on the website. App players only update through the App Store, so
// a slip here strands them for days, not minutes (docs/IOS.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { ERR, MSG, PROTOCOL_VERSION } from '../public/shared/schema.js';
import { P2P_ID_PREFIX, ROOM_CODE_ALPHABET, ROOM_CODE_LEN } from '../public/shared/constants.js';
import { ERROR_ACTION, ERROR_COPY } from '../public/js/ui/copy.js';
import { VERSION_ERR, versionErrorKey } from '../public/js/ui/version.js';
import { IN_APP, TYPED_CHAT, WEB_HOME, pageUrl, setPlayState } from '../public/js/native.js';
import { NET_FILE, netFileUrl, parseNetSettings } from '../public/js/net/net-settings.js';

test('a version refusal names the side that has to update', () => {
  const host = (hostVersion, hostApp) => ({ hostVersion, hostApp });
  // The room is newer: a website joiner reloads, an app joiner needs the App Store.
  assert.equal(versionErrorKey(host(PROTOCOL_VERSION + 1, false), false), VERSION_ERR.RELOAD);
  assert.equal(versionErrorKey(host(PROTOCOL_VERSION + 1, true), false), VERSION_ERR.RELOAD);
  assert.equal(versionErrorKey(host(PROTOCOL_VERSION + 1, false), true), VERSION_ERR.UPDATE_APP);
  // The room is older: the host has to update, in the way that fits where the host plays.
  assert.equal(versionErrorKey(host(PROTOCOL_VERSION - 1, true), false), VERSION_ERR.HOST_APP);
  assert.equal(versionErrorKey(host(PROTOCOL_VERSION - 1, true), true), VERSION_ERR.HOST_APP);
  assert.equal(versionErrorKey(host(PROTOCOL_VERSION - 1, false), true), VERSION_ERR.HOST_PAGE);
  // A host built before the version field sends none (0), and is always the older side.
  assert.equal(versionErrorKey(host(0, false), true), VERSION_ERR.HOST_PAGE);
  assert.equal(versionErrorKey(undefined, false), VERSION_ERR.HOST_PAGE);
});

test('every version message has words, and only the website reload offers a button', () => {
  for (const key of Object.values(VERSION_ERR)) {
    assert.equal(typeof ERROR_COPY[key]?.('BCDF'), 'string', key);
  }
  assert.equal(ERROR_ACTION[VERSION_ERR.RELOAD], 'Reload');
  for (const key of [VERSION_ERR.UPDATE_APP, VERSION_ERR.HOST_APP, VERSION_ERR.HOST_PAGE]) {
    assert.equal(ERROR_ACTION[key], undefined, `${key} offers only OK`);
  }
});

test('the rendezvous every build shares never changes', () => {
  // A change to any of these hides rooms from older builds, which then say "Can't find room"
  // instead of the version message. 'v1' names this scheme, not PROTOCOL_VERSION (SPEC 8.3).
  assert.equal(P2P_ID_PREFIX, 'fort-flurry-v1-');
  assert.equal(ROOM_CODE_LEN, 4);
  assert.equal(ROOM_CODE_ALPHABET, 'BCDFGHJKMNPQRSTVWXZ');
  assert.equal(MSG.HELLO, 'hello');
  assert.equal(MSG.ERROR, 'err');
  assert.equal(ERR.BAD_VERSION, 'badVersion');
});

test('the online settings file stays where every app looks for it, in the same shape', () => {
  // Installed apps read their broker and relays from this address for as long as they live, so
  // its address and these keys can only ever be added to (SPEC 8.3, 11.5).
  assert.equal(WEB_HOME, 'https://goldenmaus.github.io/fort-flurry/');
  assert.equal(NET_FILE, 'net.json');
  assert.equal(netFileUrl(true), 'https://goldenmaus.github.io/fort-flurry/net.json');
  const shape = {
    broker: { host: 'broker.example.org', port: 443, path: '/', secure: true, key: 'peerjs' },
    relays: [{ urls: ['turn:relay.example.org:3478', 'turn:relay.example.org:3478?transport=tcp'], username: 'u', credential: 'c' }],
  };
  assert.deepEqual(parseNetSettings(shape), { settings: shape, ignored: [] });
  const file = JSON.parse(readFileSync(new URL('../public/net.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(file.broker).sort(), Object.keys(shape.broker).sort());
  for (const relay of file.relays) {
    assert.ok(Object.keys(relay).every((k) => Object.hasOwn(shape.relays[0], k)), Object.keys(relay).join());
  }
});

test('net.json passes the checks of every app build still in use', async () => {
  // An installed app keeps the checks it shipped with, so loosening one in net-settings.js doesn't
  // loosen it for that app: a part it rejects quietly falls back to its bundled values, and for the
  // broker that splits its rooms from everyone else's (SPEC 11.5). One fixture per build, and every
  // test/fixtures/net-settings-app*.js counts, so adding the file is all a new build needs.
  const fixtures = new URL('./fixtures/', import.meta.url);
  const builds = readdirSync(fixtures).filter((name) => /^net-settings-app\d+\.js$/.test(name)).sort();
  assert.ok(builds.includes('net-settings-app1.js'), builds.join());
  const file = JSON.parse(readFileSync(new URL('../public/net.json', import.meta.url), 'utf8'));
  for (const build of builds) {
    const { parseNetSettings: parse } = await import(new URL(build, fixtures).href);
    assert.equal(typeof parse, 'function', build);
    const { settings, ignored } = parse(file);
    assert.deepEqual(ignored, [], build);
    assert.ok(settings.broker !== null && settings.relays !== null, `${build} reads both parts from the file`);
  }
});

test('on the website the app switches stay off', () => {
  assert.equal(IN_APP, false);
  assert.equal(TYPED_CHAT, true);
  assert.equal(pageUrl('privacy.html'), 'privacy.html');
  assert.doesNotThrow(() => setPlayState(true, true));
});
