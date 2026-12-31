# Password Generator

[![GitHub stars](https://img.shields.io/github/stars/AkagitsuneTW/password-generator)](https://github.com/AkagitsuneTW/password-generator/stargazers)
[![Latest release](https://img.shields.io/github/v/release/AkagitsuneTW/password-generator)](https://github.com/AkagitsuneTW/password-generator/releases/latest)
[![Last commit](https://img.shields.io/github/last-commit/AkagitsuneTW/password-generator/main)](https://github.com/AkagitsuneTW/password-generator/commits/main/)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](#license)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?logo=css&logoColor=white)
[![Node.js 19+](https://img.shields.io/badge/Node.js-19%2B-339933?logo=nodedotjs&logoColor=white)](#requirements)

A simple, local password generator with a browser page and a command-line tool (`passgen`). Everything runs on your own machine. No network requests, no accounts, and no passwords are stored or sent anywhere.

## Features

- Browser page (HTML + JavaScript, no dependencies) that works offline
- `passgen` command for the terminal, installable with npm, with an interactive terminal UI (`passgen -i`)
- **Random** mode: configurable length (4–256) and character sets: uppercase, lowercase, digits, symbols
- Choose exactly how many symbols to use, or leave it on Auto
- Choose which symbols to use by entering the punctuation you want in **Allowed symbols**
- Option to exclude look-alike characters (`I l 1 O 0 o`)
- **Memorable** mode: passphrases of random common words, e.g. `Maple-River-Quiet7-Lantern-Orbit`, with options for word count, separator, capitalization and a digit
- Every selected character set is guaranteed to appear at least once
- Cryptographically secure randomness (`crypto.getRandomValues`) with no modulo bias
- Strength meter with bits of entropy and estimated time to crack
- One-key copy to the clipboard
- Zero npm dependencies

## Requirements

- Node.js 19 or later (for the `passgen` command)
- Any modern browser (for the page)

## Installation

```bash
git clone <repository-url>
cd password-generator
npm install -g .
```

This installs the `passgen` command globally. To uninstall:

```bash
npm uninstall -g password-generator
```

## Usage

### Browser page

```bash
passgen
```

Opens the generator page in your default browser. You can also open `public/index.html` directly. Use the **Random / Memorable** switch at the top to pick the password type.

### Interactive terminal UI

```bash
passgen -i
```

A full-screen terminal UI with the same options as the page. The password regenerates as you change options.

| Key | Action |
| --- | --- |
| `↑` `↓` (or `k` `j`) | Move between options |
| `←` `→` (or `h` `l`) | Change the selected option |
| `space` | Toggle the selected option |
| `enter` | Edit **Allowed symbols** when selected, or generate a new password |
| `r` | New password |
| `c` | Copy the password to the clipboard |
| `tab` | Switch between Random and Memorable |
| `q` or `esc` | Quit |

Command-line options set the starting values, e.g. `passgen -i -m -w 6`. The UI uses the terminal's alternate screen, so passwords don't stay in your scrollback after you quit. Set `NO_COLOR=1` to turn off colors.

When editing **Allowed symbols**, use `Ctrl+U` to clear the field, `enter` to save, or `esc` to cancel. Use ASCII punctuation such as `!@-`. Repeated symbols count once. To generate without symbols, turn off **Symbols**.

### Command line

```bash
passgen -l 20              # one 20-character password
passgen -n 5               # five passwords
passgen --no-symbols -x    # letters and digits only, no look-alikes
passgen --symbols '!@-'    # allow only !, @, and - as symbols
passgen -l 24 -c           # generate and copy to clipboard (macOS)
passgen -m                 # memorable passphrase, e.g. Paint-Thrive-Install-Onyx-Jazz7
passgen -w 6 -s .          # 6 words separated by dots
```

| Option | Description |
| --- | --- |
| `-l, --length <n>` | Password length (4–256, default 16) |
| `--no-upper` | Exclude uppercase letters |
| `--no-lower` | Exclude lowercase letters |
| `--no-digits` | Exclude digits |
| `--no-symbols` | Exclude symbols |
| `--symbols <chars>` | Choose the allowed ASCII punctuation characters |
| `-x, --exclude-ambiguous` | Exclude look-alike characters |
| `-m, --memorable` | Generate a passphrase of random words |
| `-w, --words <n>` | Number of words (3–12, default 5) |
| `-s, --separator <char>` | Character between words (default `-`, `""` for none) |
| `--no-capitalize` | Keep words lowercase |
| `--no-number` | Do not add a digit |
| `-n, --count <n>` | Number of passwords to print (default 1) |
| `-i, --interactive` | Open the interactive terminal UI |
| `-c, --copy` | Copy the first password to the clipboard |
| `-o, --open` | Open the browser page |
| `-v, --version` | Show version |
| `-h, --help` | Show help |

## Project Structure

```plaintext
bin/passgen.js        CLI entry point
bin/tui.js            Interactive terminal UI
bin/clipboard.js      Clipboard helper (pbcopy, wl-copy, xclip, xsel or clip)
public/index.html     Browser page
public/generator.js   Shared generator logic (used by both the page and the CLI)
public/wordlist.js    Word list for memorable passphrases
test/                 Unit tests
```

## Development

```bash
npm test               # run the unit tests
npm run coverage       # run the tests and print a coverage report
```

Coverage uses Node's built-in test coverage (`--experimental-test-coverage`), so no extra dependencies are needed.

Notes:

- The report covers the code in `public/` that the tests load; the CLI files in `bin/` have no tests yet.
- `npm run coverage` needs Node.js 20.1 or later. The rest of the project still runs on Node.js 19, but that version cannot combine the coverage flag with `node --test`.
- The coverage flag is still marked experimental by Node.js, so the report format and behavior may change in future versions.
- It has only been tried on Node.js 24; older versions have not been tested.

## How strong are memorable passwords?

The word list has about 2,300 words, so each random word adds about 11 bits of entropy. The default of 5 words plus a digit gives about 61 bits ("Fair"). Use 6–7 words for important accounts (about 72–84 bits). The page and the CLI both show the estimate.

## Privacy

This tool is designed to work fully offline. The page's Content Security Policy blocks all network connections. Generated passwords exist only in memory and on your screen; they are never logged, saved, or sent over the network.

## [**Contributors**](https://github.com/AkagitsuneTW/password-generator/graphs/contributors)

- **OpenAI Codex** helped implement and test custom symbol selection and update the README.

## License

MIT
