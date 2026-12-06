const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)/;
const STATUS_BY_HEADER = [
  ['new file mode', 'new'],
  ['deleted file mode', 'deleted'],
  ['rename from ', 'moved'],
];

/**
 * Parses `git diff` output into files with numbered lines.
 * A line is `{ t: '+' | '-' | ' ', s: text, o?: old line number, n?: new line number }`.
 */
export function parseDiff(text) {
  const files = [];
  let file = null;
  let hunk = null;
  let oldNo = 0;
  let newNo = 0;
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) {
      file = { path: line.replace(/^diff --git a\/.* b\//, ''), status: 'changed', add: 0, del: 0, hunks: [] };
      files.push(file);
      hunk = null;
      continue;
    }
    if (!file) continue;
    const header = HUNK.exec(line);
    if (header) {
      oldNo = Number(header[1]);
      newNo = Number(header[2]);
      hunk = [];
      file.hunks.push(hunk);
    } else if (!hunk) {
      const status = STATUS_BY_HEADER.find(([prefix]) => line.startsWith(prefix));
      if (status) file.status = status[1];
    } else if (line[0] === '+') {
      hunk.push({ t: '+', s: line.slice(1), n: newNo++ });
      file.add++;
    } else if (line[0] === '-') {
      hunk.push({ t: '-', s: line.slice(1), o: oldNo++ });
      file.del++;
    } else if (line[0] === ' ') {
      hunk.push({ t: ' ', s: line.slice(1), o: oldNo++, n: newNo++ });
    }
  }
  return files;
}
