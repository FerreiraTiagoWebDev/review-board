import { rmSync } from 'node:fs';
import { buildFixturePage } from './fixtures.mjs';

export default async function globalSetup() {
  const dir = await buildFixturePage();
  return () => rmSync(dir, { recursive: true, force: true });
}
