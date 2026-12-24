// Runs the browser checks side by side and fails when any part fails: npm run build, then npm run test:site.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const parts = [['check-behaviour.cjs', '1/3'], ['check-behaviour.cjs', '2/3'], ['check-behaviour.cjs', '3/3'], ['check-update.cjs']];

const run = ([file, ...args]) => new Promise((done) => {
  const child = spawn(process.execPath, [fileURLToPath(new URL(file, import.meta.url)), ...args], { stdio: 'inherit' });
  child.on('error', (e) => { console.error(e.message); done(1); });
  child.on('close', (code) => done(code ?? 1)); // no code means a signal stopped it
});

const codes = await Promise.all(parts.map(run));
codes.forEach((code, i) => { if (code) console.error(`FAILED: ${parts[i].join(' ')} (exit code ${code})`); });
process.exitCode = Math.max(...codes);
