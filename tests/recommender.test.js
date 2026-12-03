import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS } from '../src/data/musicDataset.js';
import { compare, cosineSimilarity, normalizeWeights, rank } from '../src/engine/recommender.js';
import { PRESETS, parseIntent } from '../src/engine/intent.js';

test('dataset: 24 lagu unik, atribut integer 1-10', () => {
  assert.equal(new Set(TRACKS.map((t) => t.id)).size, 24);
  for (const t of TRACKS) for (const k of ['energy_tempo', 'focus_suitability', 'mood_warmth', 'chill_comfort'])
    assert.ok(Number.isInteger(t[k]) && t[k] >= 1 && t[k] <= 10);
});
test('rumus bobot dan cosine', () => {
  assert.ok(Math.abs(normalizeWeights([3, 6, 7, 10]).reduce((a, b) => a + b) - 1) < 1e-12);
  assert.ok(Math.abs(cosineSimilarity([1, 2, 3, 4], [2, 4, 6, 8]) - 1) < 1e-12);
});
test('deterministik dan delta', () => {
  const a = rank(TRACKS, PRESETS[0].pref);
  assert.deepEqual(a, rank(TRACKS, PRESETS[0].pref));
  assert.ok(compare(a, a).every((r) => r.delta === 0 && !r.isNew));
  assert.ok(compare(a, a.slice(1))[0].isNew);
});
test('parser: negasi diabaikan', () => {
  assert.equal(parseIntent('jangan terlalu cepat', [5, 5, 5, 5], 'Semua').matched, false);
  assert.equal(parseIntent('cari yang tenang buat fokus', [5, 5, 5, 5], 'Semua').category, 'Fokus & Kerja');
});
