import { spawn } from 'child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npx.cmd' : 'npx';

// Use Node's built-in --watch so backend route edits always reload cleanly
const api = spawn('node', ['--watch', 'server/index.js'], { stdio: 'inherit' });
const vite = spawn(npmCmd, ['vite'], { stdio: 'inherit', shell: isWin });

function shutdown() {
  api.kill();
  vite.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
api.on('exit', (code) => {
  if (code !== null && code !== 0) shutdown();
});
vite.on('exit', (code) => {
  if (code !== null && code !== 0) shutdown();
});
