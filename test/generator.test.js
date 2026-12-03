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
