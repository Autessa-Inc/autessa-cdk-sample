// Security test: the customer portal is public-facing, so it never calls a table. It only calls tools, and each tool
// checks whose record it is before it reads or writes a table (the tool is the intelligent proxy in front of them).
//
// This checks what a deploy would actually send (the built manifest in .autessa/) and the portal's own source.
// The same rule also runs on every build (infra/boundary.ts), so `autessa-cdk test` and `deploy` stop if it breaks.
// Run with: npm test (which builds first), or: npx autessa-cdk build && node --test tests/portal-boundary.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { portalSourceProblems } from '../infra/boundary.ts';

const manifest = JSON.parse(readFileSync(new URL('../.autessa/manifest.json', import.meta.url), 'utf8'));
const portal = manifest.apps.find((a) => a.logicalId === 'CustomerPortal');
const toolsById = new Map(manifest.resources.tools.map((t) => [t.logicalId, t.tool]));

test('the portal is a signed-in public app, not a company app', () => {
  assert.ok(portal, 'the manifest has the CustomerPortal app');
  assert.equal(portal.auth.mode, 'CUSTOM_AUTH');
});

test('the portal\'s grants contain only tools: no tables, agents or managers', () => {
  assert.deepEqual(Object.keys(portal.grants), ['tools']);
  assert.ok(portal.grants.tools.length > 0);
});

test('every tool the portal may call is a customer tool, never a table or mail tool', () => {
  for (const id of portal.grants.tools) {
    const tool = toolsById.get(id);
    assert.ok(tool, `${id} is a tool in the project`);
    assert.ok(!(tool.tags ?? []).includes('leaf'), `${id} is a table or mail tool`);
    assert.ok(!tool.toolConfig?.toolType?.startsWith('AUTESSADB_'), `${id} reaches a table directly`);
    assert.match(tool.description, /Callable by signed-in customers/, `${id} is not meant for customers`);
  }
});

test('the portal\'s grants leave out every staff, admin, set-up and mailbox tool', () => {
  for (const id of ['get_ticket', 'list_tickets', 'add_internal_note', 'update_setting', 'get_setup_status', 'add_portal_domain', 'link_support_mailbox', 'check_support_mailbox']) {
    assert.ok(!portal.grants.tools.includes(id), `the portal may call ${id}`);
  }
});

test('the portal\'s source makes no direct table calls and uses only ToolService', () => {
  assert.deepEqual(portalSourceProblems(new URL('../apps/customer-portal', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), []);
});

test('the portal\'s autessa.config.json lists no tables', () => {
  const config = JSON.parse(readFileSync(new URL('../apps/customer-portal/autessa.config.json', import.meta.url), 'utf8'));
  assert.deepEqual(config.tables, {});
});

test('the source check catches a direct table call (so a pass above means something)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'portal-boundary-'));
  try {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src', 'Sneaky.tsx'), "import { AutessaDbService, ToolService } from './autessa/services';\nAutessaDbService.query({ tableId: 't' });\n");
    const problems = portalSourceProblems(dir);
    assert.ok(problems.some((p) => p.includes('calls tables directly')), problems.join('; '));
    assert.ok(problems.some((p) => p.includes('imports AutessaDbService')), problems.join('; '));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
