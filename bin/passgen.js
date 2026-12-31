#!/usr/bin/env node
'use strict';

const path = require('path');
const { spawn } = require('child_process');
const { generate, entropyBits, generatePassphrase, passphraseEntropyBits, normalizeSymbolChars } = require('../public/generator');
const { copyToClipboard } = require('./clipboard');
const pkg = require('../package.json');

const HELP = `passgen - local password generator

Usage:
  passgen                  Open the password generator page in your browser
  passgen -i [options]     Interactive terminal UI (change options, copy with "c")
  passgen [options]        Print password(s) in the terminal

Random password options:
  -l, --length <n>         Password length (4-256, default 16)
      --no-upper           Exclude uppercase letters
      --no-lower           Exclude lowercase letters
      --no-digits          Exclude digits
      --no-symbols         Exclude symbols
      --symbols <chars>    Choose which ASCII punctuation characters to use
  -x, --exclude-ambiguous  Exclude look-alike characters (I l 1 O 0 o)

Memorable password options:
  -m, --memorable          Generate a passphrase of random words instead
  -w, --words <n>          Number of words (3-12, default 5)
  -s, --separator <char>   Character between words (default "-", "" for none)
      --no-capitalize      Keep words lowercase
      --no-number          Do not add a digit

Other options:
  -n, --count <n>          Number of passwords to print (default 1)
  -i, --interactive        Open the interactive terminal UI (options above set its start values)
  -c, --copy               Copy the (first) password to the clipboard
  -o, --open               Open the browser page (default when no options given)
  -v, --version            Show version
  -h, --help               Show this help
`;

function fail(msg) {
  console.error(`passgen: ${msg}\nRun "passgen --help" for usage.`);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { length: 16, count: 1 };
  const phrase = {};
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) fail(`${arg} needs a value`);
      return v;
    };
    switch (arg) {
      case '-l': case '--length': opts.length = Number(next()); break;
      case '-n': case '--count': opts.count = Number(next()); break;
      case '--no-upper': opts.upper = false; break;
      case '--no-lower': opts.lower = false; break;
      case '--no-digits': opts.digits = false; break;
      case '--no-symbols': opts.symbols = false; break;
      case '--symbols': {
        const chars = next();
        try { opts.symbolChars = normalizeSymbolChars(chars); }
        catch (e) { fail(e.message); }
        break;
      }
      case '-x': case '--exclude-ambiguous': opts.excludeAmbiguous = true; break;
      case '-m': case '--memorable': flags.memorable = true; break;
      case '-w': case '--words': phrase.words = Number(next()); flags.memorable = true; break;
      case '-s': case '--separator': phrase.separator = next(); flags.memorable = true; break;
      case '--no-capitalize': phrase.capitalize = false; flags.memorable = true; break;
      case '--no-number': phrase.number = false; flags.memorable = true; break;
      case '-i': case '--interactive': flags.interactive = true; break;
      case '-c': case '--copy': flags.copy = true; break;
      case '-o': case '--open': flags.open = true; break;
      case '-v': case '--version': flags.version = true; break;
      case '-h': case '--help': flags.help = true; break;
      default: fail(`unknown option: ${arg}`);
    }
  }
  return { opts, phrase, flags };
}

function openPage() {
  const file = path.join(__dirname, '..', 'public', 'index.html');
  const cmd = process.platform === 'darwin' ? 'open'
    : process.platform === 'win32' ? 'explorer'
    : 'xdg-open';
  const child = spawn(cmd, [file], { stdio: 'ignore', detached: true });
  child.on('error', () => console.log(`Open this file in your browser:\n  ${file}`));
  child.unref();
}

async function main() {
  const argv = process.argv.slice(2);
  const { opts, phrase, flags } = parseArgs(argv);

  if (flags.help) return console.log(HELP);
  if (flags.version) return console.log(pkg.version);
  if (flags.interactive) return require('./tui').run({ opts, phrase, memorable: flags.memorable });
  if (argv.length === 0 || flags.open) return openPage();

  if (!Number.isInteger(opts.count) || opts.count < 1 || opts.count > 1000) {
    fail('count must be an integer between 1 and 1000');
  }

  let passwords;
  let bits;
  try {
    const make = flags.memorable ? () => generatePassphrase(phrase) : () => generate(opts);
    passwords = Array.from({ length: opts.count }, make);
    bits = flags.memorable ? passphraseEntropyBits(phrase) : entropyBits(opts);
  } catch (e) {
    fail(e.message);
  }

  console.log(passwords.join('\n'));
  if (process.stderr.isTTY) {
    console.error(`(~${bits} bits of entropy each)`);
  }
  if (flags.copy) {
    if (await copyToClipboard(passwords[0])) console.error('(copied to clipboard)');
    else console.error('passgen: could not copy (no clipboard tool found)');
  }
}

main();
