import { git, run } from './git.mjs';

const FIELDS = 'number,title,body,url,baseRefName,headRefOid,isDraft,labels,additions,deletions,mergeable,reviewDecision,statusCheckRollup,comments';
const LIST_LIMIT = '200';

const gh = (root, ...args) => JSON.parse(run(root, 'gh', args));

export function repository(root) {
  const { nameWithOwner, defaultBranchRef } = gh(root, 'repo', 'view', '--json', 'nameWithOwner,defaultBranchRef');
  return { name: nameWithOwner, defaultBranch: defaultBranchRef.name };
}

/** The open pull requests into `base`, in the shape the project's `status` hook receives. */
export function openPullRequests(root, base) {
  return gh(root, 'pr', 'list', '--state', 'open', '--base', base, '--limit', LIST_LIMIT, '--json', FIELDS).map((listed) => ({
    number: listed.number,
    title: listed.title,
    body: listed.body,
    url: listed.url,
    base: listed.baseRefName,
    baseRef: `origin/${listed.baseRefName}`,
    headSha: listed.headRefOid,
    isDraft: listed.isDraft,
    labels: listed.labels.map(({ name }) => name),
    additions: listed.additions,
    deletions: listed.deletions,
    mergeable: listed.mergeable,
    reviewDecision: listed.reviewDecision,
    checks: (listed.statusCheckRollup ?? []).map((check) => check.conclusion ?? check.state ?? check.status),
    comments: listed.comments.map(({ body }) => body ?? ''),
  }));
}

/** Fetches each head into `refs/review/pr-<n>` so a pull request is read without being checked out. */
export function fetchHeads(root, pullRequests) {
  git(root, 'fetch', '--quiet', 'origin', ...pullRequests.map(({ number }) => `+pull/${number}/head:refs/review/pr-${number}`));
  return pullRequests.map((pullRequest) => ({ ...pullRequest, ref: `refs/review/pr-${pullRequest.number}` }));
}
