import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const curationPath = (root, number) => join(root, 'reviews', 'curation', `${number}.json`);

/**
 * The written part of one pull request's page, or null when nobody wrote one.
 * A curation that names a file or hunk the diff does not have is an error: the page would lie.
 */
export function readCuration(root, number, files) {
  const path = curationPath(root, number);
  if (!existsSync(path)) return null;
  const curation = JSON.parse(readFileSync(path, 'utf8'));
  const problems = [];
  for (const [index, step] of (curation.steps ?? []).entries()) {
    for (const part of step.show ?? []) {
      const file = files.find((candidate) => candidate.path === part.path);
      if (!file) problems.push(`step ${index + 1}: ${part.path} is not in the diff`);
      else for (const hunk of part.hunks ?? []) if (!file.hunks[hunk]) problems.push(`step ${index + 1}: ${part.path} has no hunk ${hunk}`);
    }
  }
  const stepCount = (curation.steps ?? []).length;
  for (const node of curation.map?.nodes ?? []) {
    if (node.step && node.step > stepCount) problems.push(`map: "${node.label}" points at step ${node.step}, there are ${stepCount}`);
  }
  if (problems.length) throw new Error(`${path}:\n  ${problems.join('\n  ')}`);
  return curation;
}
