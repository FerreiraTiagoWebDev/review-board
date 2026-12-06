import { dirOf } from './git.mjs';

export const KINDS = [
  { kind: 'logic', label: 'logic' },
  { kind: 'database', label: 'database' },
  { kind: 'infra', label: 'infra, scripts' },
  { kind: 'docs', label: 'docs, config' },
  { kind: 'tests', label: 'tests' },
];

const DATABASE = /(^|\/)migrations\/|\.sql$|schema\.prisma$/;

export const isTest = (path) => /\.spec\.|\.test\.|integration-spec|(^|\/)(tests?|__tests__|e2e)\//.test(path);

/** The kind of a changed file, by path alone. */
export function kindOf(path) {
  if (isTest(path)) return 'tests';
  if (DATABASE.test(path)) return 'database';
  if (/^(infra|scripts|\.github)\//.test(path) || /(^|\/)Dockerfile/.test(path)) return 'infra';
  if (/^(docs|\.claude)\//.test(path) || /\.md$/.test(path) || !path.includes('/')) return 'docs';
  return 'logic';
}

export const DEFAULT_TOUCHES = [
  { label: 'Database shape', match: DATABASE },
  { label: 'API contract', match: (path) => /\.controller\.[jt]s$|(^|\/)dto\/|\.dto\.[jt]s$|openapi/.test(path) && !isTest(path) },
  { label: 'Dependencies', match: (path) => /(^|\/)(package\.json|pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/.test(path) },
  { label: 'Infra, CI', match: (path) => /^(infra|\.github)\//.test(path) || /(^|\/)Dockerfile/.test(path) },
];

export const matches = (match, path) => (match instanceof RegExp ? match.test(path) : Boolean(match(path)));

export function touchesOf(files, touches) {
  return touches.map(({ label, match }) => ({ label, on: files.some((file) => matches(match, file.path)) }));
}

const OTHER = 'Other';
const MAX_DEFAULT_AREAS = 7;

/** Areas from the top-level folders the pull requests touch most, when the project names none. */
export function defaultAreas(allFiles) {
  const weight = new Map();
  for (const file of allFiles) {
    const top = file.path.includes('/') ? file.path.slice(0, file.path.indexOf('/')) : OTHER;
    weight.set(top, (weight.get(top) ?? 0) + file.add + file.del);
  }
  const tops = [...weight].sort((left, right) => right[1] - left[1]).map(([top]) => top);
  return tops
    .filter((top) => top !== OTHER)
    .slice(0, MAX_DEFAULT_AREAS)
    .map((top) => ({ label: top, match: (path) => path.startsWith(`${top}/`) }));
}

/** Changed lines per area, plus a trailing "Other" column only when something falls outside every area. */
export function tabulate(pullRequests, areas) {
  const columnOf = (path) => {
    const index = areas.findIndex(({ match }) => matches(match, path));
    return index < 0 ? areas.length : index;
  };
  const rows = pullRequests.map(({ files }) => {
    const cells = Array.from({ length: areas.length + 1 }, () => 0);
    for (const file of files) cells[columnOf(file.path)] += file.add + file.del;
    return cells;
  });
  const hasOther = rows.some((cells) => cells[areas.length] > 0);
  return {
    labels: [...areas.map(({ label }) => label), ...(hasOther ? [OTHER] : [])],
    rows: rows.map((cells) => (hasOther ? cells : cells.slice(0, areas.length))),
  };
}

export function sizeOf(files) {
  return KINDS.map(({ kind, label }) => ({
    kind,
    label,
    lines: files.filter((file) => file.kind === kind).reduce((sum, file) => sum + file.add + file.del, 0),
  }));
}

/** How many files sit beside the changed ones in each touched folder, untouched. */
export function untouchedSiblings(allPaths, files) {
  const perDir = {};
  for (const path of allPaths) perDir[dirOf(path)] = (perDir[dirOf(path)] ?? 0) + 1;
  const others = {};
  for (const file of files) {
    const dir = dirOf(file.path);
    others[dir] ??= perDir[dir] ?? 0;
    if (file.status !== 'deleted') others[dir] -= 1;
  }
  return others;
}
