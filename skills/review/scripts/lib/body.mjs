const CONVENTIONAL_PREFIX = /^[a-z]+(\([^)]*\))?!?:\s*/i;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const GENERATED_FOOTER = /^.*Generated with \[Claude Code\].*$/gm;

/** A pull request title as a plain name: no conventional prefix, first letter capitalised. */
export function nameOf(title) {
  const name = title.replace(CONVENTIONAL_PREFIX, '').trim() || title.trim();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The `## ` sections of a pull request body, without comments, footers or empty sections. */
export function sectionsOf(body) {
  const clean = (body ?? '').replace(HTML_COMMENT, '').replace(GENERATED_FOOTER, '');
  return clean
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const [heading, ...rest] = block.split('\n');
      return { heading: heading.trim(), text: rest.join('\n').trim() };
    })
    .filter(({ text }) => text);
}
