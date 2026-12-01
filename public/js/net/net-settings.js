// Where online play finds its services: the PeerJS broker that introduces peers, and the TURN
// relays for networks that refuse a direct connection. They live in net.json on the website, so a
// free service that moves or shuts down can be swapped without an App Store update: the app reads
// the website's copy, and the website its own (SPEC 11.5). When the file can't be read, or a part
// of it is malformed, the values bundled here stand in. Never runs in the worker.
import { IN_APP, WEB_HOME } from '../native.js';
import { RELAY_ICE_SERVERS } from './relays.js';

export const NET_FILE = 'net.json';
export const NET_READ_TIMEOUT_MS = 3000;
const MAX_RELAYS = 8;
const MAX_URLS = 8;
const MAX_TEXT = 512;

// PeerJS's own defaults: its free cloud broker. They are passed explicitly all the same, because
// for any other host PeerJS works out `secure` from the page's address, and the app's is capacitor://.
export const BUNDLED_BROKER = Object.freeze({ host: '0.peerjs.com', port: 443, path: '/', secure: true, key: 'peerjs' });
export const BUNDLED_NET = Object.freeze({ broker: BUNDLED_BROKER, relays: RELAY_ICE_SERVERS });

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.length > 0 && v.length <= MAX_TEXT;
const isPort = (v) => Number.isInteger(v) && v >= 1 && v <= 65535;
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const isHostname = (v) => typeof v === 'string' && v.length <= 253 && v.split('.').every((label) => LABEL.test(label));
const PATH = /^\/[\w.~/-]{0,200}$/;
const KEY = /^[\w.~-]{1,64}$/;
// stun:host[:port] and turn:host[:port][?transport=udp|tcp], plus their TLS forms stuns: and turns:.
// Lowercase schemes only: Chrome's own parser compares them exactly.
const ICE_URL = /^(stuns?|turns?):([A-Za-z0-9.-]+|\[[0-9A-Fa-f:.]+\])(?::(\d{1,5}))?(\?transport=(?:udp|tcp))?$/;

// 'turn', 'stun', or null for a URL RTCPeerConnection might refuse. It throws on one, and PeerJS
// builds every connection from this list, so nothing doubtful gets through.
function iceUrlKind(url) {
  if (typeof url !== 'string' || url.length > MAX_TEXT) return null;
  const m = ICE_URL.exec(url);
  if (!m) return null;
  const [, scheme, host, port, transport] = m;
  const turn = scheme.startsWith('turn');
  if (!host.startsWith('[') && !isHostname(host)) return null;
  if (port !== undefined && !isPort(Number(port))) return null;
  if (transport !== undefined && !turn) return null;
  return turn ? 'turn' : 'stun';
}

// One RTCIceServer, copied with only the fields this build knows. A TURN server needs a username
// and a credential; for STUN they are optional.
function readRelay(entry) {
  if (!isObject(entry) || !Array.isArray(entry.urls) || entry.urls.length === 0 || entry.urls.length > MAX_URLS) return null;
  const kinds = entry.urls.map(iceUrlKind);
  if (kinds.includes(null)) return null;
  const { username, credential } = entry;
  for (const v of [username, credential]) {
    if (v === undefined ? kinds.includes('turn') : !isText(v)) return null;
  }
  const relay = { urls: Object.freeze([...entry.urls]) };
  if (username !== undefined) relay.username = username;
  if (credential !== undefined) relay.credential = credential;
  return Object.freeze(relay);
}

// The whole broker or none of it: the file's host with the bundled port would be a broker nobody runs.
export function readBroker(value) {
  if (!isObject(value)) return null;
  const { host, port, path, secure, key } = value;
  const ok = isHostname(host) && isPort(port) && typeof path === 'string' && PATH.test(path)
    && typeof secure === 'boolean' && typeof key === 'string' && KEY.test(key);
  return ok ? Object.freeze({ host, port, path, secure, key }) : null;
}

// The whole list or none of it too, so a typo can't quietly shrink it. An empty list is a choice:
// direct connections only.
export function readRelays(value) {
  if (!Array.isArray(value) || value.length > MAX_RELAYS) return null;
  const relays = value.map(readRelay);
  return relays.includes(null) ? null : Object.freeze(relays);
}

// Each part stands alone, and one that is missing or malformed takes the bundled value. Keys this
// build doesn't know are skipped, so a newer file can add some. `ignored` names the parts that
// were there but malformed.
export function parseNetSettings(data) {
  const file = isObject(data) ? data : {};
  const broker = readBroker(file.broker);
  const relays = readRelays(file.relays);
  const ignored = [];
  if (broker === null && file.broker !== undefined) ignored.push('broker');
  if (relays === null && file.relays !== undefined) ignored.push('relays');
  return {
    settings: Object.freeze({ broker: broker ?? BUNDLED_NET.broker, relays: relays ?? BUNDLED_NET.relays }),
    ignored,
  };
}

// The app's copy of the site is frozen at its build, so the app asks the website. The website asks
// its own server; resolving from this module rather than the page keeps that true for any page.
export function netFileUrl(inApp = IN_APP) {
  return inApp ? WEB_HOME + NET_FILE : new URL(`../../${NET_FILE}`, import.meta.url).href;
}

// The file's contents, or null when they couldn't be had: offline, no answer in time, an HTTP
// error, or anything but a JSON object. Never throws. The timer also covers a body that stalls.
async function readNetFile(url, fetchFn, timeoutMs) {
  const abort = new AbortController();
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => {
      abort.abort();
      resolve(null);
    }, timeoutMs);
  });
  const read = (async () => {
    const res = await fetchFn(url, { cache: 'no-store', signal: abort.signal });
    if (!res.ok) return null;
    const data = await res.json();
    return isObject(data) ? data : null;
  })().catch(() => null);
  try {
    return await Promise.race([read, late]);
  } finally {
    clearTimeout(timer);
  }
}

// A good read is kept for the launch, so every later Host, Join and reconnect meets the same
// broker. A failed one gives the bundled values for that try and leaves the next to read again, so
// tapping Host while offline doesn't pin the bundled broker until the app restarts. Calls that
// overlap share one read. The game uses loadNetSettings below; tests make their own loaders.
export function makeNetSettingsLoader({ url = netFileUrl(), fetchFn = (...args) => fetch(...args), timeoutMs = NET_READ_TIMEOUT_MS } = {}) {
  let kept = null;
  let reading = null;
  return () => {
    if (kept !== null) return Promise.resolve(kept);
    reading ??= readNetFile(url, fetchFn, timeoutMs).then((data) => {
      reading = null;
      if (data === null) return BUNDLED_NET;
      const { settings, ignored } = parseNetSettings(data);
      if (ignored.length > 0) {
        console.warn(`${NET_FILE}: malformed ${ignored.map((part) => `"${part}"`).join(' and ')} ignored; this build's own values stand in`);
      }
      kept = settings;
      return settings;
    });
    return reading;
  };
}

export const loadNetSettings = makeNetSettingsLoader();
