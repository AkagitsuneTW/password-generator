'use strict';

// Interactive terminal UI for passgen. No dependencies: raw-mode keypresses
// and ANSI escape codes. Runs in the alternate screen so passwords do not stay
// in the terminal scrollback after you quit.

const readline = require('readline');
const G = require('../public/generator');
const { copyToClipboard } = require('./clipboard');

const SEPARATORS = [
  ['-', 'dash  -'],
  ['.', 'dot  .'],
  ['_', 'underscore  _'],
  [' ', 'space'],
  ['', 'none'],
];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function run(initial = {}) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY || !stdout.isTTY) {
    console.error('passgen: interactive mode needs a terminal');
    process.exit(1);
  }

  const useColor = !process.env.NO_COLOR;
  const sgr = (code, s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
  const bold = (s) => sgr('1', s);
  const dim = (s) => sgr('2', s);
  const inverse = (s) => sgr('7', s);
  const LEVEL_COLORS = ['31', '33', '32', '1;32'];

  const o = initial.opts || {};
  const p = initial.phrase || {};
  const R = {
    length: clamp(Number.isInteger(o.length) ? o.length : 16, 4, 128),
    upper: o.upper !== false,
    lower: o.lower !== false,
    digits: o.digits !== false,
    symbols: o.symbols !== false,
    symbolChars: G.normalizeSymbolChars(o.symbolChars),
    symbolCount: 0, // 0 = Auto
    excludeAmbiguous: !!o.excludeAmbiguous,
  };
  const sepIndex = SEPARATORS.findIndex(([s]) => s === p.separator);
  const M = {
    words: clamp(Number.isInteger(p.words) ? p.words : 5, 3, 12),
    sep: sepIndex === -1 ? 0 : sepIndex,
    capitalize: p.capitalize !== false,
    number: p.number !== false,
  };

  const state = {
    mode: initial.memorable ? 'memorable' : 'random',
    cursor: 0,
    password: '',
    bits: 0,
    error: '',
    status: '',
    statusColor: '32',
  };
  let statusTimer = null;
  let symbolDraft = null;

  const otherSets = () => R.upper || R.lower || R.digits;
  const maxSymbols = () => G.maxSymbolCount(R);

  const bool = (label, obj, key) => ({
    label,
    show: () => (obj[key] ? '[x]' : '[ ]'),
    change: () => { obj[key] = !obj[key]; },
  });
  const num = (label, get, set, show) => ({
    label,
    show: () => `‹ ${show ? show(get()) : get()} ›`,
    change: (d) => set(get() + d),
  });

  const FIELDS = {
    random: [
      num('Length', () => R.length, (v) => { R.length = clamp(v, 4, 128); }),
      bool('Uppercase (A-Z)', R, 'upper'),
      bool('Lowercase (a-z)', R, 'lower'),
      bool('Digits (0-9)', R, 'digits'),
      bool('Symbols', R, 'symbols'),
      {
        label: '  Allowed symbols',
        show: () => symbolDraft === null ? R.symbolChars : `${symbolDraft}▏`,
        edit: () => { symbolDraft = R.symbolChars; },
        visible: () => R.symbols,
      },
      Object.assign(
        num('  How many symbols', () => R.symbolCount,
          (v) => { R.symbolCount = clamp(v, 0, maxSymbols()); },
          (v) => (v === 0 ? 'Auto' : String(v))),
        { visible: () => R.symbols && otherSets() },
      ),
      bool('Exclude look-alikes', R, 'excludeAmbiguous'),
    ],
    memorable: [
      num('Words', () => M.words, (v) => { M.words = clamp(v, 3, 12); }),
      num('Separator', () => M.sep,
        (v) => { M.sep = (v + SEPARATORS.length) % SEPARATORS.length; },
        (v) => SEPARATORS[v][1]),
      bool('Capitalize words', M, 'capitalize'),
      bool('Add a number', M, 'number'),
    ],
  };

  const fields = () => FIELDS[state.mode].filter((f) => !f.visible || f.visible());

  function regenerate() {
    try {
      if (state.mode === 'memorable') {
        const opts = {
          words: M.words,
          separator: SEPARATORS[M.sep][0],
          capitalize: M.capitalize,
          number: M.number,
        };
        state.password = G.generatePassphrase(opts);
        state.bits = G.passphraseEntropyBits(opts);
      } else {
        if (otherSets()) R.symbolCount = clamp(R.symbolCount, 0, maxSymbols());
        const opts = { ...R };
        delete opts.symbolCount;
        if (R.symbols && otherSets() && R.symbolCount > 0) opts.symbolCount = R.symbolCount;
        state.password = G.generate(opts);
        state.bits = G.entropyBits(opts);
      }
      state.error = '';
    } catch (e) {
      state.password = '';
      state.bits = 0;
      state.error = e.message;
    }
  }

  function setStatus(msg, color) {
    state.status = msg;
    state.statusColor = color;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { state.status = ''; render(); }, 2000);
  }

  function render() {
    const out = [];
    const tab = (name, label) => (state.mode === name ? inverse(` ${label} `) : dim(` ${label} `));
    out.push('');
    out.push(`  ${bold('Password Generator')}    ${tab('random', 'Random')} ${tab('memorable', 'Memorable')}`);
    out.push('');
    out.push(state.password ? `    ${bold(state.password)}` : `    ${dim('(no password)')}`);
    out.push('');

    if (state.password) {
      const s = G.strength(state.bits);
      const color = LEVEL_COLORS[s.level];
      const meter = [0, 1, 2, 3]
        .map((i) => (i <= s.level ? sgr(color, '━━━━━') : dim('━━━━━')))
        .join(' ');
      out.push(`    ${meter}`);
      out.push(`    ${sgr(color, bold(s.label))} ${dim(`· ~${state.bits} bits · time to crack: ${G.crackTime(state.bits)}`)}`);
    } else {
      out.push('', '');
    }
    out.push('');

    const list = fields();
    state.cursor = clamp(state.cursor, 0, list.length - 1);
    list.forEach((f, i) => {
      const selected = i === state.cursor;
      const label = f.label.padEnd(22);
      const line = `${selected ? '›' : ' '} ${label} ${f.show()}`;
      out.push(`  ${selected ? sgr('36', bold(line)) : line}`);
    });

    out.push('');
    if (state.error) out.push(`  ${sgr('31', state.error)}`);
    else if (state.status) out.push(`  ${sgr(state.statusColor, state.status)}`);
    else out.push('');
    out.push('');
    if (symbolDraft !== null) {
      out.push(dim('  Type or paste symbols   backspace delete   Ctrl+U clear'));
      out.push(dim('  enter save   esc cancel'));
    } else {
      const enter = list[state.cursor].edit ? 'enter edit symbols' : 'enter new password';
      out.push(dim(`  ↑↓ move   ←→ change   space toggle   ${enter}`));
      out.push(dim('  r regenerate   c copy   tab switch mode   q quit'));
    }

    stdout.write('\x1b[H\x1b[2J' + out.join('\n'));
  }

  let exiting = false;
  function quit(code = 0) {
    if (exiting) return;
    exiting = true;
    clearTimeout(statusTimer);
    stdout.write('\x1b[?25h\x1b[?1049l'); // show cursor, leave alternate screen
    if (stdin.isTTY) stdin.setRawMode(false);
    stdin.pause();
    process.exit(code);
  }

  async function copy() {
    if (!state.password) return;
    const ok = await copyToClipboard(state.password);
    if (ok) setStatus('✓ Copied to clipboard', '32');
    else setStatus('Could not copy: no clipboard tool found (pbcopy, wl-copy, xclip, xsel or clip)', '31');
    render();
  }

  function editSymbols(str, key) {
    if (key.name === 'escape') {
      symbolDraft = null;
    } else if (key.name === 'return' || key.name === 'enter') {
      try {
        R.symbolChars = G.normalizeSymbolChars(symbolDraft);
        symbolDraft = null;
        regenerate();
        setStatus('Allowed symbols updated', '32');
      } catch (e) {
        setStatus(e.message, '31');
      }
    } else if (key.name === 'backspace') {
      symbolDraft = symbolDraft.slice(0, -1);
    } else if (key.ctrl && key.name === 'u') {
      symbolDraft = '';
    } else if (!key.ctrl && !key.meta && str && /^[\x20-\x7e]+$/.test(str)) {
      symbolDraft += str;
    }
    render();
  }

  function onKey(str, key = {}) {
    if (key.ctrl && key.name === 'c') return quit();
    if (symbolDraft !== null) return editSymbols(str, key);
    if (key.name === 'q' || key.name === 'escape') return quit();
    const list = fields();
    const field = list[state.cursor];
    switch (key.name) {
      case 'up': case 'k':
        state.cursor = (state.cursor - 1 + list.length) % list.length; break;
      case 'down': case 'j':
        state.cursor = (state.cursor + 1) % list.length; break;
      case 'left': case 'h':
        if (field.change) { field.change(-1); regenerate(); }
        break;
      case 'right': case 'l':
      case 'space':
        if (field.change) { field.change(1); regenerate(); }
        break;
      case 'return': case 'enter':
        if (field.edit) field.edit();
        else regenerate();
        break;
      case 'r': regenerate(); break;
      case 'c':
        copy(); return;
      case 'tab':
        state.mode = state.mode === 'random' ? 'memorable' : 'random';
        state.cursor = 0;
        regenerate();
        break;
      default:
        return;
    }
    render();
  }

  process.on('uncaughtException', (err) => {
    if (!exiting) stdout.write('\x1b[?25h\x1b[?1049l');
    console.error(err);
    process.exit(1);
  });

  readline.emitKeypressEvents(stdin);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.on('keypress', onKey);
  stdout.on('resize', render);

  stdout.write('\x1b[?1049h\x1b[?25l'); // alternate screen, hide cursor
  regenerate();
  render();
}

module.exports = { run };
