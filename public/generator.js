// Shared password generator. Works in the browser (as a classic <script>)
// and in Node (via require). Uses the Web Crypto API for secure randomness.
(function (root) {
  'use strict';

  var CHARSETS = {
    lower: 'abcdefghijklmnopqrstuvwxyz',
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.<>?/~',
  };

  // Characters that are easy to confuse when reading: I l 1 O 0 o
  var AMBIGUOUS = 'Il1O0o';

  function getCrypto() {
    var c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
    if (!c || typeof c.getRandomValues !== 'function') {
      throw new Error('A secure random source (crypto.getRandomValues) is not available.');
    }
    return c;
  }

  // Unbiased random integer in [0, max) using rejection sampling.
  function randomInt(max) {
    if (max <= 0 || max > 0x100000000) throw new RangeError('max out of range');
    var crypto = getCrypto();
    var buf = new Uint32Array(1);
    var limit = 0x100000000 - (0x100000000 % max);
    var x;
    do {
      crypto.getRandomValues(buf);
      x = buf[0];
    } while (x >= limit);
    return x % max;
  }

  function generate(options) {
    var opts = options || {};
    var length = opts.length == null ? 16 : Number(opts.length);
    var sets = [];
    ['lower', 'upper', 'digits', 'symbols'].forEach(function (name) {
      if (opts[name] === false) return;
      var chars = CHARSETS[name];
      if (opts.excludeAmbiguous) {
        chars = chars.split('').filter(function (ch) { return AMBIGUOUS.indexOf(ch) === -1; }).join('');
      }
      sets.push(chars);
    });

    if (!Number.isInteger(length) || length < 4 || length > 256) {
      throw new RangeError('Length must be an integer between 4 and 256.');
    }
    if (sets.length === 0) {
      throw new Error('Select at least one character set.');
    }

    var all = sets.join('');
    var chars = [];
    // Guarantee at least one character from every selected set.
    sets.forEach(function (set) { chars.push(set[randomInt(set.length)]); });
    while (chars.length < length) chars.push(all[randomInt(all.length)]);

    // Fisher-Yates shuffle so the guaranteed characters are not at the start.
    for (var i = chars.length - 1; i > 0; i--) {
      var j = randomInt(i + 1);
      var tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
    }
    return chars.join('');
  }

  // Rough strength estimate in bits: length * log2(pool size).
  function entropyBits(options) {
    var opts = options || {};
    var pool = 0;
    ['lower', 'upper', 'digits', 'symbols'].forEach(function (name) {
      if (opts[name] === false) return;
      var chars = CHARSETS[name];
      if (opts.excludeAmbiguous) {
        chars = chars.split('').filter(function (ch) { return AMBIGUOUS.indexOf(ch) === -1; }).join('');
      }
      pool += chars.length;
    });
    var length = opts.length == null ? 16 : Number(opts.length);
    return pool > 0 ? Math.floor(length * Math.log2(pool)) : 0;
  }

  var api = { generate: generate, entropyBits: entropyBits, CHARSETS: CHARSETS };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PasswordGenerator = api;
  }
})(typeof self !== 'undefined' ? self : this);
