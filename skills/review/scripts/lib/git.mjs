import { execFileSync } from 'node:child_process';

const MAX_BUFFER = 256 * 1024 * 1024;

/** Runs a command in `cwd` and returns its stdout. */
export function run(cwd, command, args) {
  return execFileSync(command, args, { cwd, encoding: 'utf8', maxBuffer: MAX_BUFFER, stdio: ['ignore', 'pipe', 'pipe'] });
}

export const git = (root, ...args) => run(root, 'git', args);

export const dirOf = (path) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');
