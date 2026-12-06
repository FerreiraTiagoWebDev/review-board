import { nameOf, sectionsOf } from './body.mjs';
import { defaultAreas, KINDS, sizeOf, tabulate, touchesOf, untouchedSiblings } from './classify.mjs';
import { readCuration } from './curation.mjs';
import { parseDiff } from './diff.mjs';
import { git } from './git.mjs';

const lines = (text) => text.split('\n').filter(Boolean);

/** One pull request's page data from its head ref; `pullRequest.ref` must already exist locally. */
export function assemblePullRequest(root, pullRequest, config) {
  const { ref } = pullRequest;
  const base = git(root, 'merge-base', pullRequest.baseRef, ref).trim();
  const reach = config.reach ? config.reach({ root, ref, base: pullRequest.baseRef }) : { files: {}, tier: '', depth: null };
  const files = parseDiff(git(root, 'diff', '-U3', '-M', base, ref)).map((file) => ({
    ...file,
    kind: config.kindOf(file.path),
    tier: reach.files[file.path]?.tier ?? '',
    reason: reach.files[file.path]?.reason ?? '',
  }));
  const status = config.status(pullRequest);
  return {
    pr: pullRequest.number,
    url: pullRequest.url,
    headSha: pullRequest.headSha,
    title: pullRequest.title,
    name: nameOf(pullRequest.title),
    impact: status.impact ?? '',
    held: status.held ?? null,
    heldDetail: status.heldDetail ?? '',
    note: status.note ?? '',
    tier: reach.tier ?? '',
    depth: reach.depth ?? null,
    touches: touchesOf(files, config.touches),
    others: untouchedSiblings(lines(git(root, 'ls-tree', '-r', '--name-only', ref)), files),
    size: sizeOf(files),
    sections: sectionsOf(pullRequest.body),
    files,
  };
}

/** The whole page's data: ready pull requests first, each with its lines per area. */
export function assembleReview(root, pullRequests, config, { repoName, builtAt }) {
  const assembled = pullRequests.map((pullRequest) => assemblePullRequest(root, pullRequest, config));
  assembled.sort((left, right) => Number(Boolean(left.held)) - Number(Boolean(right.held)));
  const areas = config.areas ?? defaultAreas(assembled.flatMap(({ files }) => files));
  const table = tabulate(assembled, areas);
  const curated = {};
  for (const pullRequest of assembled) {
    const curation = readCuration(root, pullRequest.pr, pullRequest.files);
    if (curation) curated[pullRequest.pr] = curation;
  }
  return {
    repoName,
    builtAt,
    areas: table.labels,
    kinds: KINDS,
    roles: config.roles.map(([pattern, label]) => [pattern.source, label]),
    prs: assembled.map((pullRequest, index) => ({ ...pullRequest, cells: table.rows[index] })),
    curated,
  };
}
