/**
 * The customer portal is public-facing, so it never touches a table itself: every read and write goes through a tool
 * that checks whose record it is (the tool is the intelligent proxy in front of the tables). This file holds that rule
 * in one place, and every build checks it, so `test`, `build` and `deploy` all stop if it is broken:
 *
 * - the portal's grants name tools and nothing else (no tables, agents or managers);
 * - each granted tool is a business tool a signed-in customer may call, never a table tool or a mail tool;
 * - the portal's own source (not the generated src/autessa kit) uses only ToolService, and nothing that reaches tables
 *   or the network another way;
 * - the portal's autessa.config.json lists no tables.
 *
 * tests/portal-boundary.test.mjs checks the same things in the built manifest, the way a deploy sees them.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { AppGrants, Tool } from '@autessa/cdk';
import type { ToolSpec } from './define';

/** Text that means the portal is reaching a table, or the network, without a tool. */
export const FORBIDDEN_IN_PORTAL: Array<{ pattern: RegExp; why: string }> = [
  { pattern: /AutessaDbService|autessadb/i, why: 'calls tables directly' },
  { pattern: /getAutessaResourceId\(\s*['"]tables['"]/, why: 'looks up a table id' },
  { pattern: /\bfetch\s*\(|XMLHttpRequest|axios/, why: 'calls the network without a tool' },
  { pattern: /(?:Agent|Manager|Connector|Upload|Download|Drive|Payments|Secret)Service/, why: 'uses a service other than tools' },
];

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === 'autessa' ? [] : sourceFiles(p);
    return /\.(tsx?|jsx?)$/.test(name) ? [p] : [];
  });
}

/** Problems in the portal's own source, as "file: why". Empty when it only calls tools. */
export function portalSourceProblems(appDir: string): string[] {
  const out: string[] = [];
  for (const file of sourceFiles(join(appDir, 'src'))) {
    const text = readFileSync(file, 'utf8');
    for (const f of FORBIDDEN_IN_PORTAL) if (f.pattern.test(text)) out.push(`${relative(appDir, file)}: ${f.why}`);
    for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][^'"]*autessa\/services['"]/g)) {
      const names = m[1]!.split(',').map((s) => s.trim().replace(/^type\s+/, '')).filter(Boolean);
      for (const n of names) if (n !== 'ToolService') out.push(`${relative(appDir, file)}: imports ${n}; the portal may only use ToolService`);
    }
  }
  const config = join(appDir, 'autessa.config.json');
  if (existsSync(config)) {
    const c = JSON.parse(readFileSync(config, 'utf8')) as { tables?: Record<string, unknown> };
    if (c.tables && Object.keys(c.tables).length) out.push(`autessa.config.json: lists tables (${Object.keys(c.tables).join(', ')})`);
  }
  return out;
}

/** Throws when the portal could reach anything but its customer tools. */
export function assertPortalUsesToolsOnly(appDir: string, grants: AppGrants, specs: ToolSpec[]): void {
  const problems: string[] = [];
  for (const k of Object.keys(grants) as Array<keyof AppGrants>) {
    if (k !== 'tools' && (grants[k] as unknown[] | undefined)?.length) problems.push(`its grants include ${k}; a public app may only be granted tools`);
  }
  const customerTools = new Set(specs.filter((s) => s.roles.includes('customer')).map((s) => s.name));
  for (const t of (grants.tools ?? []) as Tool[]) {
    const id = typeof t === 'string' ? t : t.logicalId;
    if (!customerTools.has(id)) problems.push(`it is granted ${id}, which isn't a tool for signed-in customers`);
  }
  problems.push(...portalSourceProblems(appDir));
  if (problems.length) throw new Error(`The customer portal must reach the tables only through tools:\n  - ${problems.join('\n  - ')}`);
}
