// Until @autessa/cdk is on npm, this project installs it from packed builds in vendor/.
//
//   npm run vendor                        # packs from ../autessa-js
//   npm run vendor -- <path-to-autessa-js>
//
// It builds and packs @autessa/core, @autessa/agents (which the CDK uses) and @autessa/cdk into vendor/, then
// reinstalls with npm ci. After release, replace the three "file:vendor/..." entries in package.json with "^0.1.0", delete
// "overrides" and vendor/, and run npm install.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(repo, process.argv[2] ?? '../autessa-js');
const vendor = join(repo, 'vendor');
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });

if (!existsSync(join(source, 'packages', 'cdk'))) {
  console.error(`autessa-js not found at ${source}. Pass its path: npm run vendor -- <path>`);
  process.exit(1);
}
mkdirSync(vendor, { recursive: true });
for (const pkg of ['core', 'agents', 'cdk']) {
  const dir = join(source, 'packages', pkg);
  run('npm', ['run', 'build'], dir);
  run('npm', ['pack', '--pack-destination', vendor], dir);
}
// npm keeps a file: tarball's recorded integrity, so without this `npm ci` would install a cached older build.
const lockPath = join(repo, 'package-lock.json');
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
for (const entry of Object.values(lock.packages ?? {})) {
  if (typeof entry.resolved === 'string' && entry.resolved.startsWith('file:vendor/')) {
    entry.integrity = `sha512-${createHash('sha512').update(readFileSync(join(repo, entry.resolved.slice('file:'.length)))).digest('base64')}`;
  }
}
writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
// npm ci, not npm install: install leaves an already-installed file: package as it was.
run('npm', ['ci', '--no-audit', '--no-fund'], repo);
console.log('Vendored @autessa/core, @autessa/agents and @autessa/cdk.');
