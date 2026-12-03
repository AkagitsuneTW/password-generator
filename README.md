# Password Generator

A simple, local password generator with a browser page and a command-line tool (`passgen`). Everything runs on your own machine. No network requests, no accounts, and no passwords are stored or sent anywhere.

## Features

- Browser page (HTML + JavaScript, no dependencies) that works offline
- `passgen` command for the terminal, installable with npm
- **Random** mode: configurable length (4–256) and character sets: uppercase, lowercase, digits, symbols
- Option to exclude look-alike characters (`I l 1 O 0 o`)
- **Memorable** mode: passphrases of random common words, e.g. `Maple-River-Quiet7-Lantern-Orbit`, with options for word count, separator, capitalization and a digit
- Every selected character set is guaranteed to appear at least once
- Cryptographically secure randomness (`crypto.getRandomValues`) with no modulo bias
- Strength estimate in bits of entropy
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

### Command line

```bash
passgen -l 20              # one 20-character password
passgen -n 5               # five passwords
passgen --no-symbols -x    # letters and digits only, no look-alikes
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
| `-x, --exclude-ambiguous` | Exclude look-alike characters |
| `-m, --memorable` | Generate a passphrase of random words |
| `-w, --words <n>` | Number of words (3–12, default 5) |
| `-s, --separator <char>` | Character between words (default `-`, `""` for none) |
| `--no-capitalize` | Keep words lowercase |
| `--no-number` | Do not add a digit |
| `-n, --count <n>` | Number of passwords to print (default 1) |
| `-c, --copy` | Copy the first password to the clipboard (macOS) |
| `-o, --open` | Open the browser page |
| `-v, --version` | Show version |
| `-h, --help` | Show help |

## Project Structure

```plaintext
bin/passgen.js        CLI entry point
public/index.html     Browser page
public/generator.js   Shared generator logic (used by both the page and the CLI)
public/wordlist.js    Word list for memorable passphrases
test/                 Unit tests
```

## Development

```bash
npm test
```

## How strong are memorable passwords?

The word list has about 2,300 words, so each random word adds about 11 bits of entropy. The default of 5 words plus a digit gives about 61 bits ("Fair"). Use 6–7 words for important accounts (about 72–84 bits). The page and the CLI both show the estimate.

## Privacy

This tool is designed to work fully offline. The page's Content Security Policy blocks all network connections. Generated passwords exist only in memory and on your screen; they are never logged, saved, or sent over the network.

## License

MIT
