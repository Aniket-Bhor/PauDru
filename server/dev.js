import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';

const api = spawn('node', ['server/index.js'], { stdio: 'inherit' });
const vite = spawn(isWin ? 'npx.cmd' : 'npx', ['vite', '--port', '5173'], {
  stdio: 'inherit',
  shell: isWin,
});

function shutdown() {
  api.kill();
  vite.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
api.on('exit', (code) => {
  if (code) process.exit(code);
});
vite.on('exit', (code) => {
  if (code) process.exit(code);
});
