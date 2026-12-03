'use strict';

const { spawn } = require('child_process');

// Clipboard commands to try, in order, for each platform.
function candidates() {
  if (process.platform === 'darwin') return [['pbcopy', []]];
  if (process.platform === 'win32') return [['clip', []]];
  return [
    ['wl-copy', []],
    ['xclip', ['-selection', 'clipboard']],
    ['xsel', ['--clipboard', '--input']],
  ];
}

// Copies text to the system clipboard. Resolves true on success, false if no
// clipboard command is available or they all fail.
function copyToClipboard(text) {
  const list = candidates();
  return new Promise((resolve) => {
    const attempt = (i) => {
      if (i >= list.length) return resolve(false);
      const [cmd, args] = list[i];
      let settled = false;
      const next = (ok) => {
        if (settled) return;
        settled = true;
        if (ok) resolve(true);
        else attempt(i + 1);
      };
      let child;
      try {
        child = spawn(cmd, args, { stdio: ['pipe', 'ignore', 'ignore'] });
      } catch (e) {
        return next(false);
      }
      child.on('error', () => next(false));
      child.on('close', (code) => next(code === 0));
      child.stdin.on('error', () => {});
      child.stdin.end(text);
    };
    attempt(0);
  });
}

module.exports = { copyToClipboard };
