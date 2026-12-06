const FAILED = new Set(['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED']);

/** Why a pull request cannot be approved yet, from GitHub's own signals; `held` is null when it is ready. */
export function defaultStatus(pullRequest) {
  const held = (short, detail) => ({ held: short, heldDetail: detail, impact: '' });
  if (pullRequest.isDraft) return held('draft', 'it is still a draft.');
  if (pullRequest.mergeable === 'CONFLICTING') return held('conflicts', 'it conflicts with its base branch.');
  if (pullRequest.checks.some((conclusion) => FAILED.has(conclusion))) return held('checks failing', 'one of its checks failed.');
  if (pullRequest.reviewDecision === 'CHANGES_REQUESTED') return held('changes requested', 'a reviewer requested changes.');
  return { held: null, heldDetail: '', impact: '' };
}
