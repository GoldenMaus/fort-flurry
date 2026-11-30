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
  ]) {
    assert.equal(isRudeName(name), true, name);
  }
});

test('a whole-word entry inside a longer word is left alone', () => {
  const whole = unshift('btt');
  assert.equal(isRudeName(`cl${whole}y`), false);
  assert.equal(isRudeName(`${whole}embly`), false);
});
