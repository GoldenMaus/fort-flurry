// Player names reach every kid in a room, so the host swaps a name with a rude word in it for the
// fallback name (room.js, SPEC 8.3). The words are stored with each letter shifted one place on
// (a→b, z→a) so this file reads cleanly. Before matching, the usual disguises come off: digits
// standing in for letters, spaces and dots between letters, repeated letters, and fancy-font letters.
//
// Most rude words also sit inside real names and ordinary words (Yamashita, Fukuda, Nazira, Siriporn,
// Atwater, class, thorny), so they only count as a whole word. Only words that almost never turn up
// inside a real name are matched anywhere, even across the gap between two words.
// test/wordfilter.test.mjs keeps a list of real names that must pass; check a change against it, and
// against names from many languages, before shipping it.

const ANYWHERE = [ // matched anywhere in the name with everything but letters taken out
  'gvdl', 'gdl', 'dvou', 'ojhhfs', 'ojhhb', 'gbhhpu', 'xipsf', 'wbhjob', 'kjaa', 'ijumfs', 'cbtubse', 'cmpxkpc',
  'iboekpc', 'dvntipu', 'qfepqijmf', 'tijuifbe', 'cvmmtiju', 'tpopgbcjudi', 'qpsotubs', 'ofpobaj',
];
const WHOLE = [ // matched only as a whole word
  'btt', 'bstf', 'bttipmf', 'evncbtt', 'kbdlbtt', 'uju', 'ujut', 'cppc', 'cppct', 'dpdl', 'ejdl', 'ejdlt',
  'qjtt', 'tfy', 'tfyz', 'sbqf', 'dvn', 'bobm', 'xbol', 'xbolfs', 'ipsoz', 'qvttz', 'gbh', 'gbht', 'ipf',
  'ipft', 'ovef', 'oveft', 'tiju', 'tijut', 'tijuuz', 'gvl', 'obaj', 'obajt', 'qpso', 'qpsop', 'uxbu',
  'uxbut', 'tmvu', 'tmvut', 'tmvuuz', 'cpofs', 'cpofst', 'qfojt', 'qfojtft', 'sfubse', 'sfubsefe', 'sfubset',
  'cjudi', 'cjudift', 'cjudiz', 'ejmep', 'ejmept', 'lll', 'npmftu', 'npmftufs',
  // common compounds, caught when typed glued together in lower case
  'qpsoivc', 'ejqtiju', 'tijuipmf', 'hsbnnbsobaj', 'dijmenpmftufs', 'cbutiju', 'ipstftiju', 'tpvqobaj', 'tijucbh',
  'tmvugbdf',
];
// Real names that match a WHOLE entry only through a repeated letter (Tiit, Bonner, Rappe, Aass, Hooe).
const ALLOW = ['ujju', 'cpoofs', 'sbqqf', 'bbtt', 'ippf'];

const unshift = (word) => word.replace(/[a-z]/g, (ch) => String.fromCharCode((ch.charCodeAt(0) - 97 + 25) % 26 + 97));
// Each letter may repeat, so "shiiit" still reads as the word.
const pattern = (word) => [...unshift(word)].map((ch) => `${ch}+`).join('');
const ANYWHERE_RE = new RegExp(ANYWHERE.map(pattern).join('|'));
const WHOLE_RE = new RegExp(`^(?:${WHOLE.map(pattern).join('|')})$`);
const ALLOWED = new Set(ALLOW.map(unshift));

const LOOKALIKE = { 0: 'o', 1: 'i', '!': 'i', '|': 'i', 3: 'e', 4: 'a', '@': 'a', 5: 's', $: 's', 7: 't', '+': 't', 8: 'b', 9: 'g' };

// NFKD first, so fancy-font capitals (𝐀, Ａ) become plain letters before lower-casing.
function plain(text) {
  return String(text).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[01!|34@5$7+89]/g, (ch) => LOOKALIKE[ch]);
}

// Capitals mark where glued words meet ("KidName"). A run of digits, or a digit with no letter after
// it, is a number ("Name99"); one digit right before a letter stands in for that letter ("N4me"), so it
// is not a gap.
const CAMEL = [/(\p{Ll}\p{Nd}*)(\p{Lu})/gu, /(\p{Lu})(\p{Lu}\p{Ll})/gu];
const NUMBER = /\p{Nd}{2,}|\p{Nd}(?!\p{L})/gu;
// Kids glue a word onto these, so each word is read once more without them ("Kidname", "xxnamexx").
const AFFIXES = /^(?:kid|lil|big|xx|the|mr)+|(?:kid|xx|lord|king|face|head|boy|girl)+$/g;

export function isRudeName(name) {
  const raw = String(name);
  const text = plain(raw);
  if (ANYWHERE_RE.test(text.replace(/[^a-z]/g, ''))) return true;
  const camel = CAMEL.reduce((t, re) => t.replace(re, '$1 $2'), raw);
  const words = [];
  for (const t of [text, plain(camel), plain(raw.replace(NUMBER, ' ')), plain(camel.replace(NUMBER, ' '))]) {
    const parts = t.split(/[^a-z]+/).filter(Boolean);
    // Letters spelled out one at a time, alone or next to other words ("Kid a.b.c 99"), read as one word.
    words.push(...parts, ...parts.map((w) => (w.length === 1 ? w : ' ')).join('').split(' ').filter((w) => w.length > 1));
  }
  words.push(...words.map((word) => word.replace(AFFIXES, '')));
  return words.some((word) => word && !ALLOWED.has(word) && WHOLE_RE.test(word));
}
