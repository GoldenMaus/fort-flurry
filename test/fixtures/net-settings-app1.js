// The checks on net.json in the first App Store build of the app, copied from
// public/js/net/net-settings.js with no imports. An installed app keeps the checks it shipped
// with for as long as it lives, so public/net.json must pass these as well as the current ones.
// test/app.test.mjs runs every test/fixtures/net-settings-app*.js against it (SPEC 11.5). Until
// this build is in the App Store, keep this file equal to the checks it ships; after that, never
// edit it: a later build that ships different checks gets net-settings-app2.js beside it
// (docs/IOS.md). The game never imports it.

// Stands in for the bundled values, so a part that falls back to them reads as null.
const BUNDLED_NET = Object.freeze({ broker: null, relays: null });

const MAX_RELAYS = 8;
const MAX_URLS = 8;
const MAX_URL_LENGTH = 512;
// WebKit and libwebrtc refuse a username or credential over 509 bytes of UTF-8, and
// RTCPeerConnection throws on one.
const MAX_SECRET_BYTES = 509;


const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const utf8 = new TextEncoder();
const isSecret = (v) => typeof v === 'string' && v.length > 0 && utf8.encode(v).length <= MAX_SECRET_BYTES;
// The Fetch standard's bad ports (fetch.spec.whatwg.org, "bad port"). Browsers refuse a broker on
// one. Chrome silently drops STUN and TURN traffic to every one of them, 53 included, and Firefox
// throws on an ICE server on any but 53, so none is allowed anywhere.
const BAD_PORTS = new Set([1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95, 101,
  102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161, 179, 389, 427, 465, 512, 513, 514,
  515, 526, 530, 531, 532, 540, 548, 554, 556, 563, 587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723, 2049, 3659,
  4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080]);
const isPort = (v) => Number.isInteger(v) && v >= 1 && v <= 65535 && !BAD_PORTS.has(v);
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const isHostname = (v) => typeof v === 'string' && v.length <= 253 && v.split('.').every((label) => LABEL.test(label));
const PATH = /^\/[\w.~/-]{0,200}$/;
const KEY = /^[\w.~-]{1,64}$/;
// stun:host[:port] and turn:host[:port][?transport=udp|tcp], plus turn's TLS form turns:. Not
// stuns:, which Firefox and Safari before iOS 18.4 refuse. Lowercase schemes only: Chrome's own
// parser compares them exactly.
const ICE_URL = /^(stun|turns?):([A-Za-z0-9.-]+|\[[0-9A-Fa-f:.]+\])(?::(\d{1,5}))?(\?transport=(?:udp|tcp))?$/;

// 'turn', 'stun', or null for a URL RTCPeerConnection might refuse. It throws on one, and PeerJS
// builds every connection from this list, so nothing doubtful gets through.
function iceUrlKind(url) {
  if (typeof url !== 'string' || url.length > MAX_URL_LENGTH) return null;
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
    if (v === undefined ? kinds.includes('turn') : !isSecret(v)) return null;
  }
  const relay = { urls: Object.freeze([...entry.urls]) };
  if (username !== undefined) relay.username = username;
  if (credential !== undefined) relay.credential = credential;
  return Object.freeze(relay);
}

// The whole broker or none of it: the file's host with the bundled port would be a broker nobody runs.
// `secure` must be true: the website is https and the app a secure page too, so both refuse a plain
// ws:// broker, and signaling must not travel in the clear anyway.
export function readBroker(value) {
  if (!isObject(value)) return null;
  const { host, port, path, secure, key } = value;
  const ok = isHostname(host) && isPort(port) && typeof path === 'string' && PATH.test(path)
    && secure === true && typeof key === 'string' && KEY.test(key);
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
// build doesn't know are skipped, so a newer file can add some, but only ever more about services:
// never code, feature switches or player-facing text (App Store guidelines 2.5.2 and 2.5.19, SPEC
// 11.5). `ignored` names the parts that were there but malformed.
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
