#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { assembleReview } from './lib/assemble.mjs';
import { loadConfig } from './lib/config.mjs';
import { git } from './lib/git.mjs';
import { fetchHeads, openPullRequests, repository } from './lib/github.mjs';
import { fillPage } from './lib/page.mjs';

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'page.html');
const OUTPUT = join('reviews', 'review.html');
const USAGE = [
  'Usage: node build.mjs [--repo <dir>] [<pr number>...]',
  '',
  'Builds reviews/review.html from the open pull requests of the repository.',
  'With numbers, only those pull requests.',
].join('\n');

const BUILT_AT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function readOptions() {
  try {
    return parseArgs({ allowPositionals: true, options: { repo: { type: 'string' }, help: { type: 'boolean' } } });
  } catch (error) {
    console.error(`${error.message}\n\n${USAGE}`);
    return process.exit(2);
  }
}

async function main() {
  const { values, positionals } = readOptions();
  if (values.help) return console.log(USAGE);
  const only = positionals.map(Number);
  if (only.some((number) => !Number.isInteger(number) || number < 1)) {
    console.error(`not a pull request number: ${positionals.join(' ')}\n\n${USAGE}`);
    return process.exit(2);
  }
  const root = git(resolve(values.repo ?? '.'), 'rev-parse', '--show-toplevel').trim();
  const config = await loadConfig(root);
  const { name, defaultBranch } = repository(root);
  const base = config.base ?? defaultBranch;
  git(root, 'fetch', '--quiet', 'origin', base);
  const open = openPullRequests(root, base).filter(({ number }) => !only.length || only.includes(number));
  const missing = only.filter((number) => !open.some((pullRequest) => pullRequest.number === number));
  if (missing.length) throw new Error(`not an open pull request into ${base}: ${missing.map((number) => `#${number}`).join(', ')}`);
  if (!open.length) return console.log(`No open pull requests into ${base}.`);

  const data = assembleReview(root, fetchHeads(root, open), config, { repoName: name, builtAt: BUILT_AT.format(new Date()) });
  const output = join(root, OUTPUT);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, fillPage(readFileSync(TEMPLATE, 'utf8'), data));

  for (const pullRequest of data.prs) {
    const state = pullRequest.held ? `held: ${pullRequest.held}` : 'ready';
    const written = data.curated[pullRequest.pr] ? ', written up' : '';
    console.log(
      `#${pullRequest.pr}  ${(pullRequest.tier || '-').padEnd(10)} ${String(pullRequest.files.length).padStart(3)} files  ${state}${written}  ${pullRequest.name}`,
    );
  }
  console.log(`\n${output}`);
}

main().catch((error) => {
  console.error(`review: ${error.message}`);
  process.exit(1);
});
