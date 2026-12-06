import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'review');
export const TEMPLATE = join(SKILL_DIR, 'assets', 'page.html');

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
};

export function tempDir(t, prefix = 'review-') {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** A throwaway git repo with helpers to write files, commit and open stand-in pull requests. */
export const makeRepo = (t) => createRepo(tempDir(t));

/** @param {string} dir an empty directory */
export function createRepo(dir) {
  const git = (...args) => execFileSync('git', args, { cwd: dir, env: GIT_ENV, encoding: 'utf8' }).trim();
  git('init', '--quiet', '--initial-branch=main');
  const write = (path, content) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  };
  const commit = (message) => {
    git('add', '--all');
    git('commit', '--quiet', '--allow-empty', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  /** A branch off main with `change` applied, described the way the GitHub listing describes a pull request. */
  const pullRequest = (number, title, change, extra = {}) => {
    git('switch', '--quiet', '-c', `pr-${number}`, 'main');
    change();
    const headSha = commit(title);
    git('switch', '--quiet', 'main');
    return {
      number,
      title,
      body: '',
      url: `https://example.com/pull/${number}`,
      base: 'main',
      baseRef: 'main',
      ref: `pr-${number}`,
      headSha,
      isDraft: false,
      labels: [],
      additions: 0,
      deletions: 0,
      mergeable: 'MERGEABLE',
      reviewDecision: '',
      checks: [],
      comments: [],
      ...extra,
    };
  };
  return { dir, git, write, commit, pullRequest };
}
