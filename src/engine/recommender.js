import { ATTRIBUTES } from '../data/musicDataset.js';

export const ALL = 'Semua';
export const METHODS = { weighted: 'Weighted Scoring', cosine: 'Cosine Similarity' };
const KEYS = ATTRIBUTES.map((a) => a.key);

/** W = U / sum(U), sehingga total bobot = 1 */
export function normalizeWeights(pref) {
  const sum = pref.reduce((a, b) => a + b, 0);
  return sum ? pref.map((v) => v / sum) : pref.map(() => 1 / pref.length);
}
export const vectorOf = (t) => KEYS.map((k) => t[k]);

export function weightedScore(pref, track) {
  const w = normalizeWeights(pref);
  return vectorOf(track).reduce((s, x, i) => s + w[i] * x, 0); // 0..10
}
export function cosineSimilarity(u, x) {
  const dot = u.reduce((s, v, i) => s + v * x[i], 0);
  const norm = Math.hypot(...u) * Math.hypot(...x);
  return norm ? dot / norm : 0; // 0..1
}

export const filterByCategory = (tracks, category) =>
  category === ALL ? tracks : tracks.filter((t) => t.category === category);

export function rank(tracks, pref, method = 'weighted', category = ALL) {
  return filterByCategory(tracks, category)
    .map((track) => {
      const score = method === 'cosine'
        ? cosineSimilarity(pref, vectorOf(track)) * 10
        : weightedScore(pref, track);
      return { track, score, percent: score * 10 };
    })
    // tie-breaker id: hasil selalu identik untuk input yang sama
    .sort((a, b) => b.score - a.score || a.track.id.localeCompare(b.track.id))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export function compare(current, previous) {
  const before = new Map((previous || []).map((r) => [r.track.id, r]));
  return current.map((r) => {
    if (!previous) return { ...r, delta: null, scoreDiff: null, isNew: false };
    const p = before.get(r.track.id);
    return p
      ? { ...r, delta: p.rank - r.rank, scoreDiff: r.score - p.score, isNew: false }
      : { ...r, delta: null, scoreDiff: null, isNew: true };
  });
}

export function explain(result, pref, method = 'weighted') {
  const x = vectorOf(result.track);
  const w = normalizeWeights(pref);
  const items = ATTRIBUTES.map((a, i) => ({ label: a.label, u: pref[i], x: x[i], w: w[i], part: w[i] * x[i], gap: x[i] - pref[i] }));
  const closest = [...items].sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap) || b.u - a.u).slice(0, 2);
  const top = [...items].sort((a, b) => b.part - a.part)[0];
  const worst = [...items].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0];

  const reason = method === 'cosine'
    ? `Pola atributnya searah ${result.percent.toFixed(1)}% dengan preferensimu. Paling dekat pada ${closest.map((c) => `${c.label} (lagu ${c.x}, target ${c.u})`).join(' dan ')}.`
    : `Kontributor skor terbesar: ${top.label} (${top.x}/10 × bobot ${(top.w * 100).toFixed(0)}% = ${top.part.toFixed(2)}). Paling dekat dengan targetmu pada ${closest[0].label} (lagu ${closest[0].x}, target ${closest[0].u}).`;

  const tradeoff = Math.abs(worst.gap) < 2
    ? 'Tidak ada trade-off berarti: semua atribut berselisih kurang dari 2 poin dari target.'
    : `Trade-off: ${worst.label} ${worst.gap > 0 ? 'lebih tinggi' : 'lebih rendah'} dari targetmu (lagu ${worst.x}, target ${worst.u}).`;

  return { reason, tradeoff, items };
}
