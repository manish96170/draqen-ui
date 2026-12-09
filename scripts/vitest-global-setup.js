// Makes `npx vitest` work on a fresh clone: regenerates the git-ignored feature index first.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export default function setup() {
  const script = fileURLToPath(new URL('./gen-feature-registry.mjs', import.meta.url));
  execFileSync(process.execPath, [script], { stdio: 'inherit' });
}
