// The name filter (public/shared/wordfilter.js) must catch rude names in their usual disguises and
// leave every ordinary name alone, above all the ones the game makes up itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isRudeName } from '../public/shared/wordfilter.js';
import { BOT_NAMES } from '../public/shared/constants.js';

// Test words are kept shifted one letter on, like the filter's own lists.
const unshift = (word) => word.replace(/[a-z]/g, (ch) => String.fromCharCode((ch.charCodeAt(0) - 97 + 25) % 26 + 97));

function listFromStore(name) {
  const src = readFileSync(new URL('../public/js/ui/store.js', import.meta.url), 'utf8');
  const found = src.match(new RegExp(`const ${name} = (\\[[^\\]]*\\])`));
  assert.ok(found, `${name} list not found in store.js`);
  return JSON.parse(found[1].replace(/'/g, '"'));
}

test('every name the game makes up passes', () => {
  const first = listFromStore('FIRST');
  const last = listFromStore('LAST');
  for (const a of first) for (const b of last) assert.equal(isRudeName(`${a} ${b}`), false, `${a} ${b}`);
  for (const bot of BOT_NAMES) assert.equal(isRudeName(bot), false, bot);
  assert.equal(isRudeName('Snowkid'), false);
});

test('ordinary words that hide a rude one pass', () => {
  for (const name of ['Class Clown', 'Grass Hopper', 'Peacock', 'Cockatoo', 'Hitchcock', 'Cucumber', 'Canal Kid',
    'Analyst', 'Grape Jam', 'Thorny Owl', 'Therapist', 'Swanky Seal', 'Hello Kid', 'Mitten', 'Assassin',
    'Bassist', 'Dickens', 'Essex', 'Spaceship', 'Matilda', 'Hoedown']) {
    assert.equal(isRudeName(name), false, name);
  }
});

test('rude names are caught, disguised or not', () => {
  const word = unshift('tiju');
  const whole = unshift('btt');
  for (const name of [
    word, word.toUpperCase(), `Big ${word} Kid`, `${word}head`, // anywhere in the name
    [...word].join(' '), [...word].join('.'), // spaced or dotted out
    word.replace('s', '5').replace('i', '1'), word.replace('i', 'iii'), // digits and repeats
    `Mr ${whole}`, `${whole} hat`, `${whole.toUpperCase()}`, whole.replace(/s/g, '$'), // whole words
    unshift('lll'), `Kid ${unshift('ijumfs')}`,
    `${whole}99`, `${whole[0].toUpperCase()}${whole.slice(1)}1`, // a number on the end
    // fancy-font capitals pasted from a text generator (mathematical bold)
    [...word.toUpperCase()].map((c) => String.fromCodePoint(0x1d400 + c.charCodeAt(0) - 65)).join(''),
  ]) {
    assert.equal(isRudeName(name), true, name);
  }
});

// A wrongly blocked name renames a real kid "Snowkid" in front of their friends, and the old filter
// did that to about a third of the Thai names and a seventh of the Japanese names in a 4,273-name
// test set. Each name here was once caught; keep them all passing.
test('real names and nicknames that only look rude pass', () => {
  for (const name of ['Yamashita', 'Kinoshita', 'Matsushita', 'Yoshitaka', 'Hiroshi Tanaka', 'Satoshi Tajiri',
    'Hitoshi7', 'Harshit', 'Ishita', 'Kshitij', 'Shital', 'Shiting', 'Shittu', 'Shitrit', 'Josh17', 'Crush It',
    'Sushi Time', 'Fukuda', 'Fukushima', 'Fuka', 'Fu Kai', 'Kung Fu Kid', 'Tofu King', 'Nazir', 'Nazia', 'Nazira',
    'Nazim', 'Ignazio', 'Ashkenazi', 'Alanazi', 'Tina Zimmerman', 'Pornchai', 'Siriporn', 'Supaporn', 'Poornima',
    'Sporn', 'Atwater', 'Matt Watson', 'Scott Watanabe', 'Saltwater', 'Fort Watch', 'Slutsky', 'Jonas Lutz',
    'Bonner', 'Carbonero', 'Turbo Nerd', 'Pennisi', 'Peniston', 'Philip Enis', 'Pierre Tardif', '8BitChamp',
    'Rabbit Chaser', 'Adil Dogan', 'Mikk Kask', 'Timo Lester', 'Tiit', 'Rappe', 'Aass', 'Ana L', 'Anna L']) {
    assert.equal(isRudeName(name), false, name);
  }
});

test('entries matched as whole words are still caught on their own', () => {
  for (const shifted of ['tiju', 'gvl', 'obaj', 'qpso', 'uxbu', 'tmvu', 'cpofs', 'qfojt', 'sfubse', 'cjudi', 'ejmep',
    'lll', 'npmftu']) {
    const word = unshift(shifted);
    for (const name of [word, word.toUpperCase(), `Kid ${word}`, `${word} 99`, [...word].join(' '), [...word].join('.')]) {
      assert.equal(isRudeName(name), true, name);
    }
  }
  assert.equal(isRudeName([...unshift('btt')].join(' ')), true);
  assert.equal(isRudeName(unshift('tijuifbe')), true);
});

test('glued, camel-case, wrapped and number forms of whole-word entries are caught', () => {
  for (const shifted of ['tiju', 'cjudi', 'obaj', 'qpso']) {
    const word = unshift(shifted);
    const Word = word[0].toUpperCase() + word.slice(1);
    for (const name of [`Kid${Word}`, `kid${word}`, `${Word}Lord`, `${word}king`, `Big${Word}`, `xX${Word}Xx`,
      `xx${word}xx`, `Kid ${[...word].join(' ')}`, `${[...word].join('.')}99`, `${Word}９９`]) {
      assert.equal(isRudeName(name), true, name);
    }
  }
});

test('names with capitals inside, initials and one-digit spellings of ordinary words pass', () => {
  for (const name of ['McDonald', 'DeShawn', 'LeBron', 'DiCaprio', 'DeKock', 'DeAnna', 'McKenzie', 'LaToya', 'JoAnn',
    'DiNazio', 'MacKenzie', 'T J Smith', 'Tit4n', 'Ass4ssin']) {
    assert.equal(isRudeName(name), false, name);
  }
});

test('a whole-word entry inside a longer word is left alone', () => {
  const whole = unshift('btt');
  assert.equal(isRudeName(`cl${whole}y`), false);
  assert.equal(isRudeName(`${whole}embly`), false);
});
