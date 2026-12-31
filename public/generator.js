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

  function normalizeSymbolChars(chars) {
    if (chars == null) return CHARSETS.symbols;
    // Printable ASCII punctuation, excluding spaces, letters, and digits.
    if (typeof chars !== 'string' || !chars || /[^\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(chars)) {
      throw new Error('Enter at least one ASCII punctuation character for symbols.');
    }
    return Array.from(new Set(chars)).join('');
  }

  function selectedSets(opts) {
    var sets = {};
    ['lower', 'upper', 'digits', 'symbols'].forEach(function (name) {
      if (opts[name] === false) return;
      var chars = name === 'symbols' ? normalizeSymbolChars(opts.symbolChars) : CHARSETS[name];
      if (opts.excludeAmbiguous) {
        chars = chars.split('').filter(function (ch) { return AMBIGUOUS.indexOf(ch) === -1; }).join('');
      }
      sets[name] = chars;
    });
    return sets;
  }

  // Validates options. symbolCount (optional) fixes the exact number of symbols;
  // null/undefined means symbols are mixed in at random like any other set.
  function parseOptions(options) {
    var opts = options || {};
    var length = opts.length == null ? 16 : Number(opts.length);
    if (!Number.isInteger(length) || length < 4 || length > 256) {
      throw new RangeError('Length must be an integer between 4 and 256.');
    }
    var sets = selectedSets(opts);
    var names = Object.keys(sets);
    if (names.length === 0) throw new Error('Select at least one character set.');

    var symbolCount = opts.symbolCount == null ? null : Number(opts.symbolCount);
    if (symbolCount !== null) {
      if (!sets.symbols) throw new Error('Symbol count needs symbols to be selected.');
      var others = names.length - 1;
      var max = others === 0 ? length : length - others;
      var min = others === 0 ? length : 1;
      if (!Number.isInteger(symbolCount) || symbolCount < min || symbolCount > max) {
        throw new RangeError('Symbol count must be between ' + min + ' and ' + max + ' for this length.');
      }
    }
    return { length: length, sets: sets, symbolCount: symbolCount };
  }

  // Largest allowed symbol count for the given options (for UI sliders).
  function maxSymbolCount(options) {
    var opts = options || {};
    var length = opts.length == null ? 16 : Number(opts.length);
    var others = Object.keys(CHARSETS).filter(function (n) { return n !== 'symbols' && opts[n] !== false; }).length;
    return others === 0 ? length : length - others;
  }

  function shuffle(chars) {
    // Fisher-Yates shuffle so guaranteed characters are not at fixed positions.
    for (var i = chars.length - 1; i > 0; i--) {
      var j = randomInt(i + 1);
      var tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
    }
    return chars;
  }

  function pick(set) { return set[randomInt(set.length)]; }

  function generate(options) {
    var o = parseOptions(options);
    var chars = [];

    if (o.symbolCount === null) {
      var all = '';
      // Guarantee at least one character from every selected set.
      Object.keys(o.sets).forEach(function (n) { chars.push(pick(o.sets[n])); all += o.sets[n]; });
      while (chars.length < o.length) chars.push(pick(all));
    } else {
      var rest = '';
      for (var k = 0; k < o.symbolCount; k++) chars.push(pick(o.sets.symbols));
      Object.keys(o.sets).forEach(function (n) {
        if (n === 'symbols') return;
        chars.push(pick(o.sets[n]));
        rest += o.sets[n];
      });
      while (chars.length < o.length) chars.push(pick(rest));
    }
    return shuffle(chars).join('');
  }

  function log2Choose(n, k) {
    var r = 0;
    for (var i = 1; i <= k; i++) r += Math.log2(n - k + i) - Math.log2(i);
    return r;
  }

  // Rough strength estimate in bits. Random mix: length * log2(pool size).
  // Fixed symbol count k: log2(C(length, k)) + k*log2(symbols) + (length-k)*log2(others).
  function entropyBits(options) {
    var o;
    try { o = parseOptions(options); } catch (e) { return 0; }
    var pool = 0;
    Object.keys(o.sets).forEach(function (n) { pool += o.sets[n].length; });
    if (o.symbolCount === null) return Math.floor(o.length * Math.log2(pool));

    var k = o.symbolCount;
    var others = pool - o.sets.symbols.length;
    var bits = log2Choose(o.length, k) + k * Math.log2(o.sets.symbols.length);
    if (others > 0) bits += (o.length - k) * Math.log2(others);
    return Math.floor(bits);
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

  // ---- Strength helpers (shared by the page and the terminal UI) --------

  var LEVELS = [
    { min: 0, label: 'Weak' },
    { min: 50, label: 'Fair' },
    { min: 80, label: 'Strong' },
    { min: 110, label: 'Very strong' },
  ];

  // Returns { level: 0-3, label } for an entropy estimate in bits.
  function strength(bits) {
    var level = 0;
    for (var i = 0; i < LEVELS.length; i++) if (bits >= LEVELS[i].min) level = i;
    return { level: level, label: LEVELS[level].label };
  }

  // Average time to guess at 10 billion guesses per second (a fast offline attack).
  function crackTime(bits) {
    var seconds = Math.pow(2, bits - 1) / 1e10;
    if (seconds < 1) return 'less than a second';
    if (seconds / 31557600 >= 1e6) return 'millions of years+';
    var units = [['year', 31557600], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
    for (var i = 0; i < units.length; i++) {
      if (seconds >= units[i][1]) {
        var n = Math.round(seconds / units[i][1]);
        return n.toLocaleString('en-US') + ' ' + units[i][0] + (n === 1 ? '' : 's');
      }
    }
  }

  var api = {
    strength: strength,
    crackTime: crackTime,
    generate: generate,
    entropyBits: entropyBits,
    maxSymbolCount: maxSymbolCount,
    normalizeSymbolChars: normalizeSymbolChars,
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
