// Tests du résumé des constats de modernité (node --test, sans navigateur ni réseau).
const test = require('node:test');
const assert = require('node:assert/strict');
const { resumer, ajouts } = require('../modernite.cjs');

// Forme réelle d'un rapport `legacy-scan --json` (modern-web-guidance 1.0.1), abrégée.
const rapport = {
  totalFindings: 1,
  guides: [{
    guideId: 'secure-external-subresources', count: 1,
    rules: [{ ruleId: 'secure-external-subresources', count: 1, findings: [{ file: 'index.html', line: 1, message: 'External third-party CDN <script> lacks Subresource Integrity' }] }],
  }],
  note: 'Checked 38 guides (52 deterministic rules; ~20% of the guidance corpus).',
};

test('resumer : total, guides et constats avec fichier et ligne', () => {
  const r = resumer(rapport);
  assert.equal(r.total, 1);
  assert.deepEqual(r.guides.map((g) => g.guide), ['secure-external-subresources']);
  assert.deepEqual(r.guides[0].constats[0], { fichier: 'index.html', ligne: 1, message: 'External third-party CDN <script> lacks Subresource Integrity' });
  assert.match(r.couverture, /20%/);
});

test('resumer : rapport vide → zéro constat', () => {
  assert.deepEqual(resumer({ totalFindings: 0, guides: [] }).guides, []);
  assert.equal(resumer(null).total, 0);
});

test('ajouts : seuls les guides absents de l\'original comptent comme code ancien ajouté', () => {
  const avant = { guides: [{ guide: 'a' }, { guide: 'b' }] };
  assert.deepEqual(ajouts(avant, { guides: [{ guide: 'a' }] }), []);
  assert.deepEqual(ajouts(avant, { guides: [{ guide: 'b' }, { guide: 'c' }] }), ['c']);
  assert.deepEqual(ajouts({ guides: [] }, { guides: [] }), []);
});
