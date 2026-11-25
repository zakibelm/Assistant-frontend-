// Tests de motion-lint sur le mouvement en CSS natif (node --test, sans navigateur).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const OUTIL = path.join(__dirname, '..', 'motion-lint.cjs');
function page(css) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-motion-'));
  fs.writeFileSync(path.join(d, 'index.html'), `<style>${css}</style><section class="carte">x</section>`);
  return d;
}
const lancer = (d, ...args) => { const r = spawnSync(process.execPath, [OUTIL, d, ...args], { encoding: 'utf8' }); return { code: r.status, sortie: r.stdout + r.stderr }; };
const KEYFRAMES = '@keyframes apparait { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }';

test('CSS natif derrière @supports et mouvement réduit : accepté comme page vivante, sans avertissement', () => {
  const d = page(`@media (prefers-reduced-motion: no-preference) { @supports ((animation-timeline: view()) and (animation-range: entry)) {
    .carte { animation: apparait linear both; animation-timeline: view(); animation-range: entry 0% cover 30%; } } } ${KEYFRAMES}`);
  try {
    const r = lancer(d, '--exiger-vie');
    assert.equal(r.code, 0, r.sortie);
    assert.match(r.sortie, /CSS natif 1/, 'la condition @supports ne compte pas comme une animation');
    assert.doesNotMatch(r.sortie, /sans @supports/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('CSS natif sans @supports : avertissement (Baseline récent), pas de blocage', () => {
  const d = page(`@media (prefers-reduced-motion: no-preference) { .carte { animation: apparait linear both; animation-timeline: view(); } } ${KEYFRAMES}`);
  try {
    const r = lancer(d, '--exiger-vie');
    assert.equal(r.code, 0, r.sortie);
    assert.match(r.sortie, /sans @supports/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('page immobile : toujours bloquée pour une variante (--exiger-vie)', () => {
  const d = page('.carte { color: red; }');
  try {
    const r = lancer(d, '--exiger-vie');
    assert.equal(r.code, 2);
    assert.match(r.sortie, /aucun mouvement/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('animation native sans prise en charge du mouvement réduit : bloquée', () => {
  const d = page(`.carte { animation: apparait linear both; animation-timeline: view(); } ${KEYFRAMES}`);
  try {
    const r = lancer(d);
    assert.equal(r.code, 2);
    assert.match(r.sortie, /prefers-reduced-motion/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
