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

  // ---- Memorable passphrases -------------------------------------------

  var SEPARATORS = ['-', '.', '_', ' ', ''];

  function getWords() {
    var words = typeof module !== 'undefined' && module.exports
      ? require('./wordlist.js')
      : root.PASSPHRASE_WORDS;
    if (!words || !words.length) throw new Error('Word list is not loaded.');
    return words;
  }

  function passphraseOptions(options) {
    var opts = options || {};
    var o = {
      words: opts.words == null ? 5 : Number(opts.words),
      separator: opts.separator == null ? '-' : String(opts.separator),
      capitalize: opts.capitalize !== false,
      number: opts.number !== false,
    };
    if (!Number.isInteger(o.words) || o.words < 3 || o.words > 12) {
      throw new RangeError('Number of words must be an integer between 3 and 12.');
    }
    if (o.separator.length > 1) throw new Error('Separator must be a single character.');
    return o;
  }

  // Random words joined by a separator, e.g. "Maple-River-Quiet7-Lantern-Orbit".
  function generatePassphrase(options) {
    var o = passphraseOptions(options);
    var list = getWords();
    var words = [];
    for (var i = 0; i < o.words; i++) {
      var w = list[randomInt(list.length)];
      if (o.capitalize) w = w.charAt(0).toUpperCase() + w.slice(1);
      words.push(w);
    }
    if (o.number) words[randomInt(words.length)] += String(randomInt(10));
    return words.join(o.separator);
  }

  // words * log2(list size), plus the random digit and its position.
  function passphraseEntropyBits(options) {
    var o = passphraseOptions(options);
    var bits = o.words * Math.log2(getWords().length);
    if (o.number) bits += Math.log2(10) + Math.log2(o.words);
    return Math.floor(bits);
  }

  var api = {
    generate: generate,
    entropyBits: entropyBits,
    generatePassphrase: generatePassphrase,
    passphraseEntropyBits: passphraseEntropyBits,
    CHARSETS: CHARSETS,
    SEPARATORS: SEPARATORS,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PasswordGenerator = api;
  }
})(typeof self !== 'undefined' ? self : this);
