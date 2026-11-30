// Player names reach every kid in a room, so the host swaps a name with a rude word in it for the
// fallback name (room.js, SPEC 8.3). The words are stored with each letter shifted one place on
// (a→b, z→a) so this file reads cleanly. Before matching, the usual disguises come off: digits
// standing in for letters, spaces and dots between letters, and repeated letters.

const ANYWHERE = [ // matched anywhere in the name with everything but letters taken out
  'gvdl', 'gvl', 'gdl', 'tiju', 'dvou', 'cjudi', 'ojhhfs', 'ojhhb', 'gbhhpu', 'xipsf', 'tmvu', 'qpso',
  'qfojt', 'wbhjob', 'uxbu', 'kjaa', 'ejmep', 'obaj', 'ijumfs', 'sfubse', 'cbtubse', 'cpofs', 'cmpxkpc',
  'iboekpc', 'dvntipu', 'npmftu', 'qfepqijmf', 'lll',
];
const WHOLE = [ // matched only as a whole word: they sit inside innocent ones (class, thorny, peacock)
  'btt', 'bstf', 'bttipmf', 'evncbtt', 'kbdlbtt', 'uju', 'ujut', 'cppc', 'cppct', 'dpdl', 'ejdl', 'ejdlt',
  'qjtt', 'tfy', 'tfyz', 'sbqf', 'dvn', 'bobm', 'xbol', 'xbolfs', 'ipsoz', 'qvttz', 'gbh', 'gbht', 'ipf',
  'ipft', 'ovef', 'oveft',
];

const unshift = (word) => word.replace(/[a-z]/g, (ch) => String.fromCharCode((ch.charCodeAt(0) - 97 + 25) % 26 + 97));
// Each letter may repeat, so "shiiit" still reads as the word.
const pattern = (word) => [...unshift(word)].map((ch) => `${ch}+`).join('');
const ANYWHERE_RE = new RegExp(ANYWHERE.map(pattern).join('|'));
const WHOLE_RE = new RegExp(`^(?:${WHOLE.map(pattern).join('|')})$`);

const LOOKALIKE = { 0: 'o', 1: 'i', '!': 'i', '|': 'i', 3: 'e', 4: 'a', '@': 'a', 5: 's', $: 's', 7: 't', '+': 't', 8: 'b', 9: 'g' };

function plain(text) {
  return String(text).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[01!|34@5$7+89]/g, (ch) => LOOKALIKE[ch]);
}

export function isRudeName(name) {
  const text = plain(name);
  if (ANYWHERE_RE.test(text.replace(/[^a-z]/g, ''))) return true;
  return text.split(/[^a-z]+/).some((word) => word && WHOLE_RE.test(word));
}
