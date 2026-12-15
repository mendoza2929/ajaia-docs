// Cross-platform dev runner: starts the API server and Vite together.
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [
  spawn(process.platform === 'win32' ? 'node' : 'node', ['--watch', 'server/index.js'], { stdio: 'inherit' }),
  spawn(npm, ['run', 'dev:client'], { stdio: 'inherit', shell: process.platform === 'win32' }),
];

function shutdown() {
  for (const c of children) c.kill();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
for (const c of children) {
  c.on('exit', (code) => { if (code !== null && code !== 0) shutdown(); });
}
