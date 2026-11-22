// Tests du skill reanimate : sa licence est versionnée, ses dépendances lourdes (Bun) jamais.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RACINE = path.join(__dirname, '..', '..');
const SKILL = '.claude/skills/reanimate';
const ignore = (f) => spawnSync('git', ['check-ignore', '-q', f], { cwd: RACINE }).status === 0;

test('reanimate : licence MIT et note de l\'atelier présentes, dépendances ignorées par git', () => {
  assert.match(fs.readFileSync(path.join(RACINE, SKILL, 'LICENSE'), 'utf8'), /MIT License/);
  const skill = fs.readFileSync(path.join(RACINE, SKILL, 'SKILL.md'), 'utf8');
  assert.match(skill, /Dans l'atelier/);
  assert.match(skill, /Jamais\*\* de reconstruction « à l'identique »/, 'la limite d\'usage sur un site tiers est écrite');
  assert.ok(ignore(`${SKILL}/scripts/node_modules/playwright/package.json`));
  for (const f of ['SKILL.md', 'LICENSE', 'scripts/capture.ts', 'scripts/bun.lock']) assert.ok(!ignore(`${SKILL}/${f}`), `${f} doit rester versionné`);
});
