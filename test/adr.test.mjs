import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const adrDir = path.resolve('docs/adr');
const requiredHeadings = [
  '## Status',
  '## Context',
  '## Decision',
  '## Alternatives Considered',
  '## Consequences',
  '## Revisit Conditions',
];

test('ADR markdown files contain required headings', async () => {
  const files = (await readdir(adrDir)).filter((file) => file.endsWith('.md'));
  assert.ok(files.length >= 3, 'template plus at least 2 ADRs expected');

  for (const file of files) {
    const markdown = await readFile(path.join(adrDir, file), 'utf8');
    for (const heading of requiredHeadings) {
      assert.match(markdown, new RegExp(`^${heading}$`, 'm'), `${file} missing ${heading}`);
    }
  }
});

test('npm audit ADR records both audit commands used by CI', async () => {
  const markdown = await readFile(path.join(adrDir, '0010-npm-audit-ci-policy.md'), 'utf8');
  const workflow = await readFile('.github/workflows/ci.yml', 'utf8');
  const commands = [...workflow.matchAll(/output=\$\((npm audit [^\n]+?) 2>&1\)/g)].map(([, command]) => command);

  assert.equal(commands.length, 2, 'expected the production gate and informational audit');
  for (const command of commands) {
    assert.ok(markdown.includes(`\`${command}\``), `ADR does not document ${command}`);
  }
});
