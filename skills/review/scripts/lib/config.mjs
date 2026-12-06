import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEFAULT_TOUCHES, kindOf } from './classify.mjs';
import { defaultStatus } from './status.mjs';

export const CONFIG_PATH = join('reviews', 'review.config.mjs');

const DEFAULTS = {
  base: null,
  areas: null,
  roles: [],
  touches: DEFAULT_TOUCHES,
  kindOf,
  status: defaultStatus,
  reach: null,
};

const KNOWN = new Set(Object.keys(DEFAULTS));

/** The project's `reviews/review.config.mjs` over the defaults; see references/config.md. */
export async function loadConfig(root) {
  const file = join(root, CONFIG_PATH);
  if (!existsSync(file)) return { ...DEFAULTS };
  const given = (await import(pathToFileURL(file).href)).default ?? {};
  const unknown = Object.keys(given).filter((key) => !KNOWN.has(key));
  if (unknown.length) throw new Error(`${CONFIG_PATH}: unknown option ${unknown.join(', ')}`);
  return { ...DEFAULTS, ...given };
}
