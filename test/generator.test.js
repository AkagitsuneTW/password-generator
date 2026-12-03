'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { generate, CHARSETS } = require('../public/generator');

test('default length is 16', () => {
  assert.strictEqual(generate().length, 16);
});

test('respects length', () => {
  assert.strictEqual(generate({ length: 40 }).length, 40);
});

test('includes at least one char from each selected set', () => {
  for (let i = 0; i < 200; i++) {
    const pw = generate({ length: 4 });
    for (const set of Object.values(CHARSETS)) {
      assert.ok([...pw].some((c) => set.includes(c)), `${pw} missing a char from ${set}`);
    }
  }
});

test('only uses selected sets', () => {
  const pw = generate({ length: 64, upper: false, symbols: false });
  assert.match(pw, /^[a-z0-9]+$/);
});

test('excludes ambiguous characters', () => {
  for (let i = 0; i < 50; i++) {
    assert.doesNotMatch(generate({ length: 64, excludeAmbiguous: true }), /[Il1O0o]/);
  }
});

test('rejects bad input', () => {
  assert.throws(() => generate({ length: 2 }), RangeError);
  assert.throws(() => generate({ upper: false, lower: false, digits: false, symbols: false }));
});

const { generatePassphrase, passphraseEntropyBits } = require('../public/generator');
const WORDS = require('../public/wordlist');

test('word list has unique lowercase words', () => {
  assert.ok(WORDS.length >= 2000);
  assert.strictEqual(new Set(WORDS).size, WORDS.length);
  for (const w of WORDS) assert.match(w, /^[a-z]{3,8}$/);
});

test('passphrase defaults: 5 capitalized words, one digit, dash separated', () => {
  for (let i = 0; i < 100; i++) {
    const parts = generatePassphrase().split('-');
    assert.strictEqual(parts.length, 5);
    for (const p of parts) assert.match(p, /^[A-Z][a-z]+\d?$/);
    assert.strictEqual(parts.join('').replace(/\D/g, '').length, 1);
    for (const p of parts) assert.ok(WORDS.includes(p.replace(/\d/, '').toLowerCase()));
  }
});

test('passphrase options', () => {
  const pw = generatePassphrase({ words: 7, separator: ' ', capitalize: false, number: false });
  const parts = pw.split(' ');
  assert.strictEqual(parts.length, 7);
  for (const p of parts) assert.ok(WORDS.includes(p));
});

test('passphrase entropy grows with words', () => {
  assert.ok(passphraseEntropyBits({ words: 6 }) > passphraseEntropyBits({ words: 5 }));
  assert.ok(passphraseEntropyBits({ words: 5, number: false }) >= 55);
});

test('passphrase rejects bad input', () => {
  assert.throws(() => generatePassphrase({ words: 2 }), RangeError);
  assert.throws(() => generatePassphrase({ separator: '--' }));
});
